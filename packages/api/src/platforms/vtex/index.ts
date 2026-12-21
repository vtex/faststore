import { mergeTypeDefs } from '@graphql-tools/merge'
import { mergeSchemas } from '@graphql-tools/schema'
import { type GraphQLSchema, isSchema } from 'graphql'
import {
  applyDirectives,
  executableSchemaWithDirectiveDefinitions,
} from '../../directives'
import authDirective from '../../directives/auth'
import cacheControlDirective from '../../directives/cacheControl'
import { ResolverTrace } from '../../observability/telemetry'
import type { FeatureFlags, Options, Resolver } from '../../typings/globals'
import type { Clients } from './clients'
import { getClients } from './clients'
import type { SearchArgs } from './clients/search'
import type { Loaders } from './loaders'
import { getLoaders } from './loaders'
import { getResolvers as nativeGetResolvers } from './resolvers'
import typeDefs from './typeDefs'
import type { Channel } from './utils/channel'
import ChannelMarshal from './utils/channel'
import { isLocationOutsideCacheKey } from './utils/locationKey'
import {
  type InferredLocationDebug,
  isDeliveryPromiseEnabled,
} from './utils/validateSessionHelpers'

export interface GraphqlContext {
  /** Request scope ID */
  id: string
  clients: Clients
  loaders: Loaders
  /**
   * @description Storage updated at each request.
   *
   * Use this datastructure to store and share small values in the context.
   * Use it with caution since dependecy injection leads to a more complex code
   * */
  storage: {
    channel: Required<Channel>
    locale: string
    flags: FeatureFlags
    /** Project-supplied extension of the sort map. See `Options.customSortMap`. */
    customSortMap: Record<string, string>
    searchArgs?: Omit<SearchArgs, 'type'>
    cookies: Map<string, Record<string, string>>
    /**
     * Cached in-flight localized product lookups keyed by "productId:locale".
     * Stores the promise (not just the resolved value) so concurrent sibling
     * resolvers (slug validation, otherLocales, breadcrumb) dedupe to a single
     * Catalog Dataplane request within the same request.
     */
    productTranslationsCache?: Map<
      string,
      Promise<import('./clients/catalog').LocalizedProductEntry | null>
    >
    /**
     * In-flight shopper validation for this request. Every `@auth` field
     * awaits the same promise, so a list of protected fields does not call
     * VTEX ID once per item.
     */
    userAuthentication?: Promise<void>
  }
  headers: Record<string, string>
  account: string
  OTEL_ENABLED: boolean
  /** Discovery config passed from @faststore/core, including localization settings. */
  discoveryConfig?: Record<string, unknown>
  /** The request's cache-busting `v` param, passed by @faststore/core. */
  v?: unknown
  /**
   * On a Delivery Promise store, whether `v` does not name the location of the
   * request's `vtex_segment`. Such an answer must not reach a shared CDN entry,
   * so @faststore/core makes it private.
   */
  locationOutsideCacheKey?: boolean
  /** Temporary diagnostics for the inferred-location investigation. */
  inferredLocationDebug?: InferredLocationDebug
}

export const GraphqlVtexContextFactory = async (options: Options) => {
  return (ctx: any): GraphqlContext => {
    ctx.storage = {
      channel: ChannelMarshal.parse(options.channel),
      flags: options.flags ?? {},
      locale: options.locale,
      customSortMap: options.customSortMap ?? {},
      cookies: new Map<string, Record<string, string>>(),
    }
    ctx.account = options.account
    ctx.OTEL_ENABLED = options.OTEL_ENABLED
    ctx.discoveryConfig = options.discoveryConfig
    ctx.locationOutsideCacheKey =
      isDeliveryPromiseEnabled(options.discoveryConfig) &&
      isLocationOutsideCacheKey(ctx.headers?.cookie, ctx.v)
    // Build clients/loaders last: they capture `ctx` and read storage,
    // discoveryConfig, etc. at request time, so everything they may depend on
    // must already be assigned.
    ctx.clients = getClients(options, ctx)
    ctx.loaders = getLoaders(options, ctx)

    return ctx
  }
}

export type GraphqlResolver<S = any, V = any, R = any> = Resolver<
  GraphqlContext,
  S,
  V,
  R
>

export function getResolvers() {
  const resolvers = nativeGetResolvers()

  const finalResolvers: any = {}
  for (const [key, resolver] of Object.entries(resolvers)) {
    finalResolvers[key] = Object.fromEntries(
      Object.entries(resolver).map(([name, resolverFunction]) => {
        if (typeof resolverFunction !== 'function')
          return [name, resolverFunction]

        return [name, ResolverTrace(resolverFunction, `${key}(${name})`)]
      })
    )
  }

  return finalResolvers as typeof resolvers
}

// Array order is the composition order. `auth` stays last so its wrapper is
// the outermost and runs before `cacheControl` writes a cache policy.
const directives = [cacheControlDirective, authDirective]

/**
 * Native type definitions plus the `@auth` and `@cacheControl` definitions,
 * with no resolvers and no transformers. Use this when only the SDL is
 * needed (merging a store schema, generating types). `GraphqlVtexSchema`
 * applies the transformers.
 */
export const platformTypeDefs = mergeTypeDefs([
  ...directives.map((directive) => directive.typeDefs),
  typeDefs,
])

export function GraphqlVtexSchema(mergeSchema?: GraphQLSchema) {
  const platformSchema = executableSchemaWithDirectiveDefinitions(
    directives,
    getResolvers(),
    typeDefs
  )

  // Directives must be applied once, after merging: transforming the native
  // schema first leaves store fields unwrapped, and transforming the store
  // schema first overrides native resolvers with wrappers around nothing.
  // A mergeSchema whose resolvers are already wrapped is left alone; see
  // `directives/applied.ts`.
  const schema =
    mergeSchema && isSchema(mergeSchema)
      ? mergeSchemas({ schemas: [platformSchema, mergeSchema] })
      : platformSchema

  return applyDirectives(schema, directives)
}

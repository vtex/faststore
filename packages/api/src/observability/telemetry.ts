import { logger, OTELAPI } from '@faststore/diagnostics'
import { name, version } from '../../package.json' with { type: 'json' }

/** OpenTelemetry log emitter; a no-op while telemetry is disabled. */
export const OTELLogger = logger('@faststore/api')

export const ResolverTrace = <
  TContext extends {
    OTEL_ENABLED: boolean
    account: string
    discoveryConfig: Record<string, any>
  },
  TSource = any,
  TVars = any,
  TReturn = any,
>(
  fn: (source: TSource, vars: TVars, context: TContext, info: any) => TReturn,
  resolverName = 'Unknown Graphql Resolver'
) => {
  return (
    source: TSource,
    vars: TVars,
    graphqlContext: TContext,
    info: any
  ): TReturn => {
    if (!graphqlContext?.OTEL_ENABLED) {
      return fn(source, vars, graphqlContext, info)
    }

    const span = OTELAPI.trace.getTracer('Graphql').startSpan(resolverName, {
      kind: OTELAPI.SpanKind.INTERNAL,
      attributes: {
        timestamp: Date.now(),
        '@faststore_version': version,
        '@faststore_package_name': name,
        '@faststore_account_name': graphqlContext.account,
        '@faststore_environment': process.env.NODE_ENV,
        '@faststore_resolver_parent_type': info?.parentType?.name,
        '@faststore_resolver_field_name': info?.fieldName,
      },
    })

    const otelContext = OTELAPI.trace.setSpan(OTELAPI.context.active(), span)

    try {
      const result = OTELAPI.context.with(otelContext, () =>
        fn(source, vars, graphqlContext, info)
      )

      if (result instanceof Promise) {
        return result.then(
          (value) => {
            span.end()

            return value
          },
          (error) => recordResolverError(error, span, resolverName)
        ) as TReturn
      }

      span.end()

      return result
    } catch (error) {
      return recordResolverError(error, span, resolverName)
    }
  }
}

type ResolverErrorSummary = {
  name: string
  type?: string
  status?: number
  code?: string
  stack?: string
}

// System error codes such as `ECONNREFUSED` or `ETIMEDOUT`, set when the
// upstream can't be reached: on the error itself by node-fetch's `FetchError`,
// and on `error.cause` by Node's native fetch (`TypeError: fetch failed`).
// Anything else is dropped, so free text can't get in through `code`.
const ERROR_CODE = /^[A-Z0-9_]+$/

/**
 * What a resolver failure may log: the error's name, its FastStore type and
 * HTTP status, its system error code, and the stack frames. The message is left out because client
 * errors carry the upstream response body there (see `fetchAPI`), which can
 * echo customer data.
 */
function summarizeResolverError(error: unknown): ResolverErrorSummary {
  if (typeof error !== 'object' || error === null) {
    return { name: typeof error }
  }

  const { name, message, extensions, code, cause, stack } = error as {
    name?: unknown
    message?: unknown
    extensions?: { type?: unknown; status?: unknown }
    code?: unknown
    cause?: { code?: unknown } | null
    stack?: unknown
  }

  const summary: ResolverErrorSummary = {
    name: typeof name === 'string' ? name : 'Error',
  }

  if (typeof extensions?.type === 'string') {
    summary.type = extensions.type
  }

  if (typeof extensions?.status === 'number') {
    summary.status = extensions.status
  }

  const systemCode = [code, cause?.code].find(
    (candidate): candidate is string =>
      typeof candidate === 'string' && ERROR_CODE.test(candidate)
  )

  if (systemCode) {
    summary.code = systemCode
  }

  const frames =
    typeof stack === 'string' ? stackFrames(stack, message) : undefined

  if (frames) {
    summary.stack = frames
  }

  return summary
}

/**
 * The stack without its `name: message` header, so only the frames remain.
 * The header's name is the one the error had when it was created (for
 * `FastStoreError` that is still `Error`), so any single-line name is
 * accepted. A stack that does not start with the header is dropped, since
 * there is no safe way to tell the message apart from the frames.
 */
function stackFrames(stack: string, message: unknown): string | undefined {
  const text = typeof message === 'string' ? message : ''
  const headerEnd = text === '' ? stack.indexOf('\n') : headerEndOf(stack, text)

  return headerEnd === -1 ? undefined : stack.slice(headerEnd + 1)
}

function headerEndOf(stack: string, message: string): number {
  const marker = `: ${message}\n`
  const markerStart = stack.indexOf(marker)

  if (markerStart === -1 || stack.slice(0, markerStart).includes('\n')) {
    return -1
  }

  return markerStart + marker.length - 1
}

/** Marks the span as failed and rethrows, keeping call sites linear. */
function recordResolverError(
  error: unknown,
  span: OTELAPI.Span,
  resolverName: string
): never {
  const summary = summarizeResolverError(error)
  const reason = summary.status ?? summary.code
  const label =
    reason === undefined ? summary.name : `${summary.name} (${reason})`

  span.setStatus({ code: OTELAPI.SpanStatusCode.ERROR })
  span.recordException({
    name: summary.name,
    message: label,
    code: summary.code,
    stack: summary.stack,
  })
  span.end()

  console.error(`Error at resolver: ${resolverName}: \n %o`, summary)
  OTELLogger('error', 'Error at resolver: %s\n%o', resolverName, summary)

  // The caller still gets the original error, message included.
  throw error
}

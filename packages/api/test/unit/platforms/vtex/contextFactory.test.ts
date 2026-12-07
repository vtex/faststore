import { describe, expect, it } from 'vitest'

import { GraphqlVtexContextFactory } from '../../../../src/platforms/vtex'
import { locationKeyOf } from '../../../../src/platforms/vtex/utils/locationKey'
import type { Options } from '../../../../src/typings/globals'

const options = (deliveryPromise: Record<string, unknown>) =>
  ({
    platform: 'vtex',
    account: 'storeframework',
    environment: 'vtexcommercestable',
    channel: '{"salesChannel":"1"}',
    locale: 'en-US',
    subDomainPrefix: ['www'],
    hideUnavailableItems: false,
    incrementAddress: false,
    flags: {},
    discoveryConfig: { deliveryPromise },
  }) as unknown as Options

const located = `vtex_segment=${Buffer.from(
  JSON.stringify({ channel: '1', facets: 'zip-code=01310-000;country=BRA;' })
).toString('base64')}`
const otherKey = locationKeyOf({ 'zip-code': '20040-000', country: 'BRA' })

describe('GraphqlVtexContextFactory cache scope', () => {
  it('starts private when v names another location than the segment', async () => {
    const factory = await GraphqlVtexContextFactory(options({ enabled: true }))

    const ctx = factory({ headers: { cookie: located }, v: otherKey })

    expect(ctx.cacheControl).toEqual({ scope: 'private' })
  })

  it('starts private for a located segment without v', async () => {
    const factory = await GraphqlVtexContextFactory(options({ enabled: true }))

    const ctx = factory({ headers: { cookie: located } })

    expect(ctx.cacheControl).toEqual({ scope: 'private' })
  })

  it('sets no scope when v is the key of the segment', async () => {
    const factory = await GraphqlVtexContextFactory(options({ enabled: true }))
    const key = locationKeyOf({ 'zip-code': '01310-000', country: 'BRA' })

    const ctx = factory({ headers: { cookie: located }, v: key })

    expect(ctx.cacheControl).toBeUndefined()
  })

  it('sets no scope on a store without Delivery Promise', async () => {
    const factory = await GraphqlVtexContextFactory(options({ enabled: false }))

    const ctx = factory({ headers: { cookie: located }, v: otherKey })

    expect(ctx.cacheControl).toBeUndefined()
  })

  it('sets no scope for a server-side call without headers', async () => {
    const factory = await GraphqlVtexContextFactory(options({ enabled: true }))

    const ctx = factory({ headers: {} })

    expect(ctx.cacheControl).toBeUndefined()
  })
})

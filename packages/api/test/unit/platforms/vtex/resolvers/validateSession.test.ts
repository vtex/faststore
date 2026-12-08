import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { validateSession } from '../../../../../src/platforms/vtex/resolvers/validateSession'
import ChannelMarshal from '../../../../../src/platforms/vtex/utils/channel'
import { updatesContextStorageCookies } from '../../../../../src/platforms/vtex/utils/cookies'
import { locationKeyOf } from '../../../../../src/platforms/vtex/utils/locationKey'
import { resetPostalCodeLookups } from '../../../../../src/platforms/vtex/utils/validateSessionHelpers'
import {
  ForbiddenError,
  UnauthorizedError,
} from '../../../../../src/platforms/errors'

// Body Session Manager returns for an SC the shopper cannot use.
const SC_RESTRICTED =
  '{"type":"Unauthorized","message":"App store returned with status code 401 (Unauthorized). Message: You must be logged in to access the requested SalesChannel"}'

const baseSession = {
  locale: 'pt-BR',
  currency: { code: 'BRL', symbol: 'R$' },
  country: 'BRA',
  channel: ChannelMarshal.stringify({
    salesChannel: '1',
    regionId: '',
    seller: '',
    hasOnlyDefaultSalesChannel: true,
  }),
  deliveryMode: null,
  addressType: null,
  city: 'São Paulo',
  postalCode: null,
  geoCoordinates: { latitude: -23.5, longitude: -46.6 },
  person: null,
  b2b: null,
  marketingData: {
    utmCampaign: '',
    utmMedium: '',
    utmSource: '',
    utmiCampaign: '',
    utmiPage: '',
    utmiPart: '',
  },
  refreshAfter: null,
}

type ContextOptions = {
  headers?: Record<string, string>
  discoveryConfig?: Record<string, unknown>
  storage?: Record<string, unknown>
}

const makeContext = (
  sessionNamespaces: Record<string, unknown> = {},
  { headers = { cookie: '' }, discoveryConfig, storage }: ContextOptions = {}
) => {
  const session = vi.fn().mockResolvedValue({
    namespaces: {
      store: {
        channel: { value: '1' },
        currencyCode: { value: 'BRL' },
        currencySymbol: { value: 'R$' },
        countryCode: { value: 'BRA' },
      },
      checkout: { regionId: { value: '' } },
      profile: null,
      shopper: null,
      authentication: null,
      public: null,
      ...sessionNamespaces,
    },
  })

  return {
    clients: {
      commerce: {
        session,
        checkout: {
          address: vi.fn(),
          region: vi.fn(),
        },
        vtexid: { validate: vi.fn() },
        masterData: { getContractById: vi.fn() },
      },
    },
    headers,
    account: 'sabrinastore',
    discoveryConfig,
    storage,
  } as any
}

describe('validateSession', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('follows Session Manager for a legacy pinned channel without marker', async () => {
    const ctx = makeContext({
      store: {
        channel: { value: '4' },
        currencyCode: { value: 'BRL' },
        currencySymbol: { value: 'R$' },
        countryCode: { value: 'BRA' },
      },
    })
    const oldSession = {
      ...baseSession,
      channel: ChannelMarshal.stringify({
        salesChannel: '1',
        regionId: '',
        seller: '',
        hasOnlyDefaultSalesChannel: false,
      }),
    }

    const result = await validateSession(
      null,
      { session: oldSession, search: '' },
      ctx
    )

    expect(JSON.parse(result!.channel!)).toMatchObject({
      salesChannel: '4',
      hasOnlyDefaultSalesChannel: false,
    })
  })

  it('keeps an orderForm-adopted sales channel and its marker', async () => {
    const ctx = makeContext()
    const oldSession = {
      ...baseSession,
      channel: JSON.stringify({
        salesChannel: '2',
        regionId: '',
        seller: '',
        hasOnlyDefaultSalesChannel: false,
        salesChannelSource: 'orderForm',
      }),
    }

    const result = await validateSession(
      null,
      { session: oldSession, search: '' },
      ctx
    )

    expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(1)
    expect(
      new URLSearchParams(ctx.clients.commerce.session.mock.calls[0][0]).get(
        'sc'
      )
    ).toBe('2')
    expect(result).not.toBeNull()
    expect(JSON.parse(result!.channel!)).toMatchObject({
      salesChannel: '2',
      salesChannelSource: 'orderForm',
    })
  })

  it('retries without `sc` when Session Manager rejects the requested SC', async () => {
    const ctx = makeContext({
      store: {
        channel: { value: '4' },
        currencyCode: { value: 'BRL' },
        currencySymbol: { value: 'R$' },
        countryCode: { value: 'BRA' },
      },
    })
    const sessionResponse =
      await ctx.clients.commerce.session.getMockImplementation()!()
    ctx.clients.commerce.session
      .mockReset()
      .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
      .mockResolvedValueOnce(sessionResponse)
    const oldSession = {
      ...baseSession,
      channel: ChannelMarshal.stringify({
        salesChannel: '1',
        regionId: '',
        seller: '',
        hasOnlyDefaultSalesChannel: false,
      }),
    }

    const result = await validateSession(
      null,
      { session: oldSession, search: '' },
      ctx
    )

    const [first, retry] = ctx.clients.commerce.session.mock.calls.map(
      ([search]: [string]) => new URLSearchParams(search)
    )

    expect(first.get('sc')).toBe('1')
    expect(retry.has('sc')).toBe(false)
    expect(JSON.parse(result!.channel!).salesChannel).toBe('4')
  })

  describe('seller resolution sales channel', () => {
    const regionalizedSession = {
      ...baseSession,
      postalCode: '01310-100',
      channel: ChannelMarshal.stringify({
        salesChannel: '1',
        regionId: '',
        seller: 'seller-a',
        hasOnlyDefaultSalesChannel: false,
      }),
    }

    const regionalizedContext = () => {
      const ctx = makeContext({
        store: {
          channel: { value: '4' },
          currencyCode: { value: 'BRL' },
          currencySymbol: { value: 'R$' },
          countryCode: { value: 'BRA' },
        },
      })
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])

      return ctx
    }

    it('uses the requested `sc` when Session Manager accepts it', async () => {
      const ctx = regionalizedContext()

      await validateSession(
        null,
        { session: regionalizedSession, search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ salesChannel: '1' })
      )
    })

    it('uses the SC resolved by Session Manager after a rejected `sc`', async () => {
      const ctx = regionalizedContext()
      const sessionResponse =
        await ctx.clients.commerce.session.getMockImplementation()!()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
        .mockResolvedValueOnce(sessionResponse)

      const result = await validateSession(
        null,
        { session: regionalizedSession, search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ salesChannel: '4' })
      )
      expect(JSON.parse(result!.channel!)).toMatchObject({
        salesChannel: '4',
        seller: 'seller-a',
      })
    })

    it('falls back to the client SC when the retry also fails', async () => {
      const ctx = regionalizedContext()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
        .mockRejectedValueOnce(new Error('session down'))

      await validateSession(
        null,
        { session: regionalizedSession, search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ salesChannel: '1' })
      )
    })
  })

  describe('rejected orderForm-adopted sales channel', () => {
    const adoptedSession = (extra: Record<string, unknown> = {}) => ({
      ...baseSession,
      channel: JSON.stringify({
        salesChannel: '6',
        regionId: '',
        seller: '',
        hasOnlyDefaultSalesChannel: false,
        salesChannelSource: 'orderForm',
        ...extra,
      }),
    })

    const contextResolving = (salesChannel: string) => {
      const ctx = makeContext({
        store: {
          channel: { value: salesChannel },
          currencyCode: { value: 'BRL' },
          currencySymbol: { value: 'R$' },
          countryCode: { value: 'BRA' },
        },
      })

      return ctx
    }

    it('drops the marker, retries without `sc` and records the rejected SC', async () => {
      const ctx = contextResolving('4')
      const sessionResponse =
        await ctx.clients.commerce.session.getMockImplementation()!()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
        .mockResolvedValueOnce(sessionResponse)

      const result = await validateSession(
        null,
        { session: adoptedSession(), search: '' },
        ctx
      )

      const [first, retry] = ctx.clients.commerce.session.mock.calls.map(
        ([search]: [string]) => new URLSearchParams(search)
      )
      const channel = JSON.parse(result!.channel!)

      expect(first.get('sc')).toBe('6')
      expect(retry.has('sc')).toBe(false)
      expect(channel).toMatchObject({
        salesChannel: '4',
        rejectedSalesChannel: '6',
      })
      expect(channel).not.toHaveProperty('salesChannelSource')
    })

    it('retries but keeps the adoption on a 401 not about the sales channel', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const ctx = contextResolving('4')
      const sessionResponse =
        await ctx.clients.commerce.session.getMockImplementation()!()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(
          new UnauthorizedError('{"message":"Invalid token"}')
        )
        .mockResolvedValueOnce(sessionResponse)

      const result = await validateSession(
        null,
        { session: adoptedSession(), search: '' },
        ctx
      )

      const channel = JSON.parse(result!.channel!)

      expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(2)
      expect(channel).toMatchObject({
        salesChannel: '6',
        salesChannelSource: 'orderForm',
      })
      expect(channel).not.toHaveProperty('rejectedSalesChannel')
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('unrecognized error'),
        expect.stringContaining('Invalid token')
      )
    })

    it('keeps the adoption when the rejected `sc` came from the page URL', async () => {
      const ctx = contextResolving('4')
      const sessionResponse =
        await ctx.clients.commerce.session.getMockImplementation()!()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
        .mockResolvedValueOnce(sessionResponse)

      const result = await validateSession(
        null,
        { session: adoptedSession(), search: '?sc=9' },
        ctx
      )

      const [first, retry] = ctx.clients.commerce.session.mock.calls.map(
        ([search]: [string]) => new URLSearchParams(search)
      )
      const channel = JSON.parse(result!.channel!)

      expect(first.get('sc')).toBe('9')
      expect(retry.has('sc')).toBe(false)
      expect(channel).toMatchObject({
        salesChannel: '6',
        salesChannelSource: 'orderForm',
      })
      expect(channel).not.toHaveProperty('rejectedSalesChannel')
    })

    it('forgets a recorded rejection when the shopper changes (login/logout)', async () => {
      const ctx = makeContext({
        profile: {
          id: { value: 'shopper-2' },
          email: { value: 'b@c.com' },
          firstName: { value: 'B' },
          lastName: { value: 'C' },
        },
      })

      const result = await validateSession(
        null,
        {
          session: {
            ...baseSession,
            person: null,
            channel: JSON.stringify({
              salesChannel: '1',
              regionId: '',
              seller: '',
              hasOnlyDefaultSalesChannel: false,
              rejectedSalesChannel: '6',
            }),
          },
          search: '',
        },
        ctx
      )

      expect(JSON.parse(result!.channel!)).not.toHaveProperty(
        'rejectedSalesChannel'
      )
    })

    it('records a fresh rejection even when the shopper changed in the same validation', async () => {
      const ctx = contextResolving('4')
      const sessionResponse =
        await ctx.clients.commerce.session.getMockImplementation()!()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new UnauthorizedError(SC_RESTRICTED))
        .mockResolvedValueOnce(sessionResponse)

      const result = await validateSession(
        null,
        {
          session: {
            ...adoptedSession(),
            person: {
              id: 'shopper-1',
              email: 'a@b.com',
              givenName: 'A',
              familyName: 'B',
            },
          },
          search: '',
        },
        ctx
      )

      expect(JSON.parse(result!.channel!)).toMatchObject({
        salesChannel: '4',
        rejectedSalesChannel: '6',
      })
    })

    it('keeps the adoption when the retry also fails', async () => {
      const ctx = makeContext()
      ctx.clients.commerce.session
        .mockReset()
        .mockRejectedValueOnce(new ForbiddenError(SC_RESTRICTED))
        .mockRejectedValueOnce(new Error('session down'))

      const result = await validateSession(
        null,
        { session: adoptedSession(), search: '' },
        ctx
      )

      const channel = JSON.parse(result!.channel!)

      expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(2)
      // The marker (not this flag) keeps the SC; the flag keeps its pre-4.6
      // meaning: Session Manager returned no `store.channel`.
      expect(channel).toMatchObject({
        salesChannel: '6',
        salesChannelSource: 'orderForm',
        hasOnlyDefaultSalesChannel: true,
      })
      expect(channel).not.toHaveProperty('rejectedSalesChannel')
    })

    it('does not retry a rejected URL-derived SC', async () => {
      const ctx = {
        ...makeContext(),
        discoveryConfig: { localization: { enabled: true } },
      }
      ctx.clients.commerce.session.mockRejectedValue(
        new ForbiddenError(SC_RESTRICTED)
      )

      const result = await validateSession(
        null,
        { session: adoptedSession({ salesChannelSource: 'url' }), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(1)
      expect(JSON.parse(result!.channel!)).toMatchObject({
        salesChannel: '6',
        salesChannelSource: 'url',
      })
    })

    it('keeps a recorded rejection on later validations', async () => {
      const ctx = contextResolving('4')

      const session = {
        ...baseSession,
        channel: JSON.stringify({
          salesChannel: '4',
          regionId: '',
          seller: '',
          hasOnlyDefaultSalesChannel: false,
          rejectedSalesChannel: '6',
        }),
      }

      const result = await validateSession(null, { session, search: '' }, ctx)

      // `null` means the session is unchanged, rejection included.
      expect(JSON.parse((result ?? session).channel!)).toMatchObject({
        salesChannel: '4',
        rejectedSalesChannel: '6',
      })
    })
  })

  it('does not retry on non-authorization failures', async () => {
    const ctx = makeContext()
    ctx.clients.commerce.session.mockRejectedValue(new Error('session down'))

    await validateSession(null, { session: baseSession, search: '' }, ctx)

    expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(1)
  })

  it('adopts Session Manager sales channel for the default client channel', async () => {
    const ctx = makeContext({
      store: {
        channel: { value: '4' },
        currencyCode: { value: 'BRL' },
        currencySymbol: { value: 'R$' },
        countryCode: { value: 'BRA' },
      },
    })

    const result = await validateSession(
      null,
      { session: baseSession, search: '' },
      ctx
    )

    expect(JSON.parse(result!.channel!)).toMatchObject({
      salesChannel: '4',
      hasOnlyDefaultSalesChannel: false,
    })
  })

  it('survives Session Manager failures', async () => {
    const ctx = makeContext()
    ctx.clients.commerce.session.mockRejectedValue(new Error('session down'))

    const result = await validateSession(
      null,
      { session: baseSession, search: '' },
      ctx
    )

    expect(result).not.toBeNull()
    expect(JSON.parse(result!.channel!).salesChannel).toBe('1')
  })

  it('loads precise location when city/geo are missing', async () => {
    const ctx = makeContext()
    ctx.clients.commerce.checkout.address.mockResolvedValue({
      city: 'Curitiba',
      geoCoordinates: [-49.2, -25.4],
    })

    const result = await validateSession(
      null,
      {
        session: {
          ...baseSession,
          city: null,
          geoCoordinates: null,
          postalCode: '80010-000',
        },
        search: '',
      },
      ctx
    )

    expect(ctx.clients.commerce.checkout.address).toHaveBeenCalled()
    expect(result?.city).toBe('Curitiba')
    expect(result?.geoCoordinates).toEqual({
      latitude: -25.4,
      longitude: -49.2,
    })
  })

  it('maps profile into person when Session Manager returns one', async () => {
    const ctx = makeContext({
      profile: {
        id: { value: 'p1' },
        email: { value: 'a@b.com' },
        firstName: { value: 'Ada' },
        lastName: { value: 'Lovelace' },
      },
    })

    const result = await validateSession(
      null,
      { session: baseSession, search: '' },
      ctx
    )

    expect(result?.person).toEqual({
      id: 'p1',
      email: 'a@b.com',
      givenName: 'Ada',
      familyName: 'Lovelace',
    })
  })

  it('resolves a seller when channel has one and postal code is set', async () => {
    const ctx = makeContext()
    ctx.clients.commerce.checkout.region.mockResolvedValue([
      { sellers: [{ id: 'seller-a' }] },
    ])

    const result = await validateSession(
      null,
      {
        session: {
          ...baseSession,
          postalCode: '01310-100',
          channel: ChannelMarshal.stringify({
            salesChannel: '1',
            regionId: '',
            seller: 'seller-a',
            hasOnlyDefaultSalesChannel: true,
          }),
        },
        search: '',
      },
      ctx
    )

    expect(ctx.clients.commerce.checkout.region).toHaveBeenCalled()
    expect(JSON.parse(result!.channel!).seller).toBe('seller-a')
  })
})

describe('validateSession: session stuck on the SC 1 fallback (SO-685)', () => {
  const storeOnSc4 = (ctx: any) => ({
    ...ctx,
    storage: {
      channel: ChannelMarshal.parse('{"salesChannel":"4","regionId":""}'),
    },
  })

  const stuckSession = (extra: Record<string, unknown> = {}) => ({
    ...baseSession,
    channel: JSON.stringify({
      salesChannel: '1',
      regionId: '',
      seller: '',
      hasOnlyDefaultSalesChannel: false,
      ...extra,
    }),
  })

  const requestedSc = (ctx: any) =>
    new URLSearchParams(ctx.clients.commerce.session.mock.calls[0][0]).get('sc')

  it('asks Session Manager for the store SC instead of SC 1', async () => {
    const ctx = storeOnSc4(
      makeContext({
        store: {
          channel: { value: '4' },
          currencyCode: { value: 'BRL' },
          currencySymbol: { value: 'R$' },
          countryCode: { value: 'BRA' },
        },
      })
    )

    const result = await validateSession(
      null,
      { session: stuckSession(), search: '' },
      ctx
    )

    expect(requestedSc(ctx)).toBe('4')
    expect(JSON.parse(result!.channel!).salesChannel).toBe('4')
  })

  it('keeps SC 1 when Session Manager assigns it on purpose', async () => {
    const ctx = storeOnSc4(makeContext())

    const result = await validateSession(
      null,
      { session: stuckSession(), search: '' },
      ctx
    )

    expect(requestedSc(ctx)).toBe('4')
    expect(JSON.parse((result ?? stuckSession()).channel!).salesChannel).toBe(
      '1'
    )
  })

  it('does not touch SC 1 when the store itself runs on SC 1', async () => {
    const ctx = {
      ...makeContext(),
      storage: { channel: ChannelMarshal.parse('{"salesChannel":"1"}') },
    }

    await validateSession(null, { session: stuckSession(), search: '' }, ctx)

    expect(requestedSc(ctx)).toBe('1')
  })

  it('does not touch an explicit SC 1 (marker or ?sc= in the URL)', async () => {
    const withMarker = storeOnSc4(makeContext())
    await validateSession(
      null,
      {
        session: stuckSession({ salesChannelSource: 'orderForm' }),
        search: '',
      },
      withMarker
    )

    const withUrl = storeOnSc4(makeContext())
    await validateSession(
      null,
      { session: stuckSession(), search: '?sc=1' },
      withUrl
    )

    expect(requestedSc(withMarker)).toBe('1')
    expect(requestedSc(withUrl)).toBe('1')
  })
})

describe('validateSession: URL marker without localization', () => {
  it('drops a leftover URL marker and follows Session Manager', async () => {
    const ctx = makeContext({
      store: {
        channel: { value: '4' },
        currencyCode: { value: 'BRL' },
        currencySymbol: { value: 'R$' },
        countryCode: { value: 'BRA' },
      },
    })

    const result = await validateSession(
      null,
      {
        session: {
          ...baseSession,
          channel: JSON.stringify({
            salesChannel: '2',
            regionId: '',
            seller: '',
            hasOnlyDefaultSalesChannel: false,
            salesChannelSource: 'url',
          }),
        },
        search: '',
      },
      ctx
    )

    const channel = JSON.parse(result!.channel!)

    expect(channel.salesChannel).toBe('4')
    expect(channel).not.toHaveProperty('salesChannelSource')
  })
})

describe('validateSession: inferred location and location key', () => {
  const ON = {
    deliveryPromise: {
      enabled: true,
      mandatory: false,
      inferredLocation: { enabled: true },
    },
  }
  const FLAG_OFF = { deliveryPromise: { enabled: true, mandatory: false } }

  const CLOUDFRONT = {
    'cloudfront-viewer-country': 'BR',
    'cloudfront-viewer-postal-code': '01310',
  }

  // What Checkout answers for each synthetic CEP
  const CITIES: Record<string, string> = {
    '01310-000': 'São Paulo',
    '20040-000': 'Rio de Janeiro',
  }

  const segment = (facets: string) =>
    Buffer.from(JSON.stringify({ channel: '1', facets })).toString('base64')

  const SP_FACETS = 'zip-code=01310-000;country=BRA;'
  const RJ_FACETS = 'zip-code=20040-000;country=BRA;'
  const TYPED_FACETS = 'zip-code=04538-133;country=BRA;'
  const SP_KEY = locationKeyOf({ 'zip-code': '01310-000', country: 'BRA' })
  const RJ_KEY = locationKeyOf({ 'zip-code': '20040-000', country: 'BRA' })
  const TYPED_KEY = locationKeyOf({ 'zip-code': '04538-133', country: 'BRA' })

  // No postal code, city or coordinates
  const unlocated = { ...baseSession, city: null, geoCoordinates: null }

  const context = ({
    headers = CLOUDFRONT,
    cookie = '',
    discoveryConfig = ON,
  }: {
    headers?: Record<string, string>
    cookie?: string
    discoveryConfig?: Record<string, unknown>
  } = {}) => {
    const ctx = makeContext(
      {},
      {
        headers: { cookie, ...headers },
        discoveryConfig,
        storage: { cookies: new Map() },
      }
    )
    ctx.clients.commerce.checkout.address.mockImplementation(
      async ({ postalCode }: { postalCode: string }) => ({
        city: CITIES[postalCode] ?? '',
        geoCoordinates: [-46.63, -23.55],
      })
    )

    return ctx
  }

  /** Session Manager answers with a new `vtex_segment`, which the client keeps in storage. */
  const sessionManagerSets = (ctx: any, value: string) => {
    const respond = ctx.clients.commerce.session.getMockImplementation()

    ctx.clients.commerce.session.mockImplementation(async (search: string) => {
      updatesContextStorageCookies(ctx, `vtex_segment=${value}; path=/`)

      return respond(search)
    })
  }

  const sent = (ctx: any) =>
    new URLSearchParams(ctx.clients.commerce.session.mock.calls[0][0])

  const token = (claims: Record<string, unknown>) =>
    `VtexIdclientAutCookie_sabrinastore=x.${Buffer.from(
      JSON.stringify(claims)
    ).toString('base64')}.y`

  beforeEach(() => {
    resetPostalCodeLookups()
    // The report samples nothing unless a test says otherwise
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the synthetic CEP and returns the lookup city and the key, never the CEP', async () => {
    const ctx = context()
    sessionManagerSets(ctx, segment(SP_FACETS))
    vi.spyOn(Math, 'random').mockReturnValue(0.05)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(1)
    expect(sent(ctx).get('postalCode')).toBe('01310-000')
    expect(sent(ctx).has('geoCoordinates')).toBe(false)
    expect(SP_KEY).toEqual(expect.any(String))
    expect(result).toMatchObject({
      postalCode: null,
      city: 'São Paulo',
      geoCoordinates: null,
      locationKey: SP_KEY,
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(JSON.parse(warn.mock.calls[0][0])).toEqual({
      event: 'faststore.inferredLocation',
      rate: 0.1,
      outcome: 'applied',
    })
    expect(warn.mock.calls[0][0]).not.toContain('01310')
  })

  it('reports a stopped evaluation too, once per validation', async () => {
    const ctx = context({
      discoveryConfig: {
        deliveryPromise: { ...ON.deliveryPromise, mandatory: true },
      },
    })
    vi.spyOn(Math, 'random').mockReturnValue(0.05)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await validateSession(null, { session: unlocated, search: '' }, ctx)

    expect(warn).toHaveBeenCalledTimes(1)
    expect(JSON.parse(warn.mock.calls[0][0])).toMatchObject({
      outcome: 'mandatory',
    })
  })

  it('returns null when given its own approximate session, after sending the CEP again', async () => {
    const first = context()
    sessionManagerSets(first, segment(SP_FACETS))
    const approximate = await validateSession(
      null,
      { session: unlocated, search: '' },
      first
    )

    const again = context()
    sessionManagerSets(again, segment(SP_FACETS))
    const result = await validateSession(
      null,
      { session: approximate!, search: '' },
      again
    )

    expect(approximate?.locationKey).toBe(SP_KEY)
    expect(sent(again).get('postalCode')).toBe('01310-000')
    expect(result).toBeNull()
  })

  it('restores the key of its approximate session given back without the property, then returns null', async () => {
    const first = context()
    sessionManagerSets(first, segment(SP_FACETS))
    const approximate = await validateSession(
      null,
      { session: unlocated, search: '' },
      first
    )
    const { locationKey: _locationKey, ...withoutKey } = approximate!

    // A missing property compares as `null`, and this key is not `null`
    const again = context()
    sessionManagerSets(again, segment(SP_FACETS))
    const restored = await validateSession(
      null,
      { session: withoutKey, search: '' },
      again
    )

    const last = context()
    sessionManagerSets(last, segment(SP_FACETS))
    const result = await validateSession(
      null,
      { session: restored!, search: '' },
      last
    )

    expect(sent(again).get('postalCode')).toBe('01310-000')
    expect(restored).toEqual(approximate)
    expect(result).toBeNull()
  })

  it('reports no change only because a session persisted before the upgrade lacks the property', async () => {
    const options = { discoveryConfig: FLAG_OFF, headers: {} }
    const output = await validateSession(
      null,
      { session: baseSession, search: '' },
      context(options)
    )
    const { locationKey: _locationKey, ...persisted } = output!

    const result = await validateSession(
      null,
      { session: persisted, search: '' },
      context(options)
    )

    expect(output).toHaveProperty('locationKey', null)
    expect(result).toBeNull()
  })

  it('follows a new recognized prefix with its CEP, city and key', async () => {
    const ctx = context({
      headers: { ...CLOUDFRONT, 'cloudfront-viewer-postal-code': '20040' },
      cookie: `vtex_segment=${segment(SP_FACETS)}`,
    })
    sessionManagerSets(ctx, segment(RJ_FACETS))

    const result = await validateSession(
      null,
      {
        session: { ...unlocated, city: 'São Paulo', locationKey: SP_KEY },
        search: '',
      },
      ctx
    )

    expect(sent(ctx).get('postalCode')).toBe('20040-000')
    expect(RJ_KEY).not.toBe(SP_KEY)
    expect(result).toMatchObject({
      postalCode: null,
      city: 'Rio de Janeiro',
      locationKey: RJ_KEY,
    })
  })

  it('looks the channel seller up in the region of the synthetic CEP', async () => {
    const ctx = context()
    ctx.clients.commerce.checkout.region.mockResolvedValue([
      { sellers: [{ id: 'seller-a' }] },
    ])
    const session = {
      ...unlocated,
      channel: ChannelMarshal.stringify({
        salesChannel: '1',
        regionId: '',
        seller: 'seller-a',
        hasOnlyDefaultSalesChannel: false,
      }),
    }

    const result = await validateSession(null, { session, search: '' }, ctx)

    expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
      expect.objectContaining({ postalCode: '01310-000', geoCoordinates: null })
    )
    expect(JSON.parse(result!.channel!).seller).toBe('seller-a')
  })

  describe('region lookup for a seller channel', () => {
    const sellerSession = (
      regionId = '',
      postalCode: string | null = null,
      locationKey: string | null = null
    ) => ({
      ...unlocated,
      postalCode,
      locationKey,
      channel: ChannelMarshal.stringify({
        salesChannel: '1',
        regionId,
        seller: 'seller-a',
        hasOnlyDefaultSalesChannel: false,
      }),
    })

    it('keeps the seller when the lookup with the synthetic CEP fails, logging no CEP', async () => {
      const ctx = context()
      ctx.clients.commerce.checkout.region.mockRejectedValue(
        new Error('region down')
      )
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const result = await validateSession(
        null,
        { session: sellerSession(), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '01310-000' })
      )
      expect(result).toMatchObject({ postalCode: null, city: 'São Paulo' })
      expect(JSON.parse(result!.channel!).seller).toBe('seller-a')
      for (const call of [...error.mock.calls, ...warn.mock.calls]) {
        expect(JSON.stringify(call)).not.toContain('01310')
      }
    })

    it('drops the seller the region of the synthetic CEP does not have, with the Session Manager region', async () => {
      const ctx = context()
      const respond = ctx.clients.commerce.session.getMockImplementation()
      ctx.clients.commerce.session.mockImplementation(
        async (search: string) => {
          const data = await respond(search)

          return {
            namespaces: {
              ...data.namespaces,
              checkout: { regionId: { value: 'region-from-session' } },
            },
          }
        }
      )
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-b' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession('stale-region'), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '01310-000' })
      )
      const channel = JSON.parse(result!.channel!)
      expect(channel).not.toHaveProperty('seller')
      expect(channel.regionId).toBe('region-from-session')
    })

    it('asks the region of a synthetic CEP once per process', async () => {
      const ctx = context()
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])

      const first = await validateSession(
        null,
        { session: sellerSession(), search: '' },
        ctx
      )
      const second = await validateSession(
        null,
        { session: sellerSession(), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledTimes(1)
      expect(JSON.parse(first!.channel!).seller).toBe('seller-a')
      expect(JSON.parse(second!.channel!).seller).toBe('seller-a')
    })

    it('keeps the seller when the region lookup with the synthetic CEP and coordinates fails', async () => {
      const ctx = context()
      ctx.clients.commerce.checkout.region.mockRejectedValue(
        new Error('region down')
      )
      vi.spyOn(console, 'error').mockImplementation(() => {})

      const result = await validateSession(
        null,
        {
          session: {
            ...sellerSession(),
            geoCoordinates: { latitude: -23.55, longitude: -46.63 },
          },
          search: '',
        },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({
          postalCode: '01310-000',
          geoCoordinates: { latitude: -23.55, longitude: -46.63 },
        })
      )
      expect(JSON.parse(result!.channel!).seller).toBe('seller-a')
    })

    it('keeps the seller of an approximate session that the region of the segment CEP has, without the header', async () => {
      // The VTEX session still holds the synthetic CEP
      const ctx = context({
        headers: {},
        cookie: `vtex_segment=${segment(SP_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        ctx
      )

      expect(sent(ctx).has('postalCode')).toBe(false)
      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({
          postalCode: '01310-000',
          geoCoordinates: null,
        })
      )
      // Unchanged: the client keeps its channel, seller included
      expect(result).toBeNull()
    })

    it('drops the seller of an approximate session that the region of the segment CEP does not have', async () => {
      const ctx = context({
        headers: {},
        cookie: `vtex_segment=${segment(SP_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-b' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '01310-000' })
      )
      expect(JSON.parse(result!.channel!)).not.toHaveProperty('seller')
    })

    it('keeps the seller of an approximate session when the region lookup with the segment CEP fails', async () => {
      const ctx = context({
        headers: {},
        cookie: `vtex_segment=${segment(SP_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockRejectedValue(
        new Error('region down')
      )

      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '01310-000' })
      )
      expect(result).toBeNull()
    })

    it('checks the seller against the region of the segment CEP while a failed lookup is remembered', async () => {
      const ctx = context({ cookie: `vtex_segment=${segment(SP_FACETS)}` })
      ctx.clients.commerce.checkout.address.mockRejectedValue(
        new Error('checkout down')
      )
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        ctx
      )

      expect(sent(ctx).has('postalCode')).toBe(false)
      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '01310-000' })
      )
      expect(result).toBeNull()
    })

    it('answers the segment CEP from the region the inference remembered, without a new request', async () => {
      // The inference stores a region that does not have seller-a
      const inferred = context()
      sessionManagerSets(inferred, segment(SP_FACETS))
      inferred.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-b' }] },
      ])
      await validateSession(
        null,
        { session: sellerSession(), search: '' },
        inferred
      )

      const withoutHeader = context({
        headers: {},
        cookie: `vtex_segment=${segment(SP_FACETS)}`,
      })
      withoutHeader.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])
      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        withoutHeader
      )

      expect(inferred.clients.commerce.checkout.region).toHaveBeenCalledTimes(1)
      expect(
        withoutHeader.clients.commerce.checkout.region
      ).not.toHaveBeenCalled()
      expect(result).not.toBeNull()
      expect(JSON.parse(result!.channel!)).not.toHaveProperty('seller')
    })

    it('with the flag off, drops the seller that the region of the segment zip-code does not have', async () => {
      const ctx = context({
        discoveryConfig: FLAG_OFF,
        headers: {},
        cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-b' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession(), search: '' },
        ctx
      )

      expect(sent(ctx).has('postalCode')).toBe(false)
      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({
          postalCode: '04538-133',
          geoCoordinates: null,
        })
      )
      expect(result!.locationKey).toBe(TYPED_KEY)
      expect(JSON.parse(result!.channel!)).not.toHaveProperty('seller')
    })

    it('with the flag off, keeps the seller that the region of the segment zip-code has', async () => {
      const ctx = context({
        discoveryConfig: FLAG_OFF,
        headers: {},
        cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockResolvedValue([
        { sellers: [{ id: 'seller-a' }] },
      ])

      const result = await validateSession(
        null,
        { session: sellerSession('', null, TYPED_KEY), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '04538-133' })
      )
      // Unchanged: the client keeps its channel, seller included
      expect(result).toBeNull()
    })

    it('with the flag off, keeps the seller when the region lookup with the segment zip-code fails', async () => {
      const ctx = context({
        discoveryConfig: FLAG_OFF,
        headers: {},
        cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
      })
      ctx.clients.commerce.checkout.region.mockRejectedValue(
        new Error('region down')
      )

      const result = await validateSession(
        null,
        { session: sellerSession('', null, TYPED_KEY), search: '' },
        ctx
      )

      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '04538-133' })
      )
      expect(result).toBeNull()
    })

    it('drops the seller when the client sends a key but the segment has no zip-code', async () => {
      // e.g. an expired VTEX session, which starts again without a CEP
      const ctx = context({ headers: {} })

      const result = await validateSession(
        null,
        { session: sellerSession('', null, SP_KEY), search: '' },
        ctx
      )

      expect(result!.locationKey).toBeNull()
      expect(JSON.parse(result!.channel!)).not.toHaveProperty('seller')
    })

    it('still drops the seller of a session that has no location', async () => {
      const ctx = context({ headers: {} })

      const result = await validateSession(
        null,
        { session: sellerSession(), search: '' },
        ctx
      )

      expect(JSON.parse(result!.channel!)).not.toHaveProperty('seller')
    })

    it('still fails when the lookup with a typed postal code fails', async () => {
      const ctx = context()
      ctx.clients.commerce.checkout.region.mockRejectedValue(
        new Error('region down')
      )

      await expect(
        validateSession(
          null,
          { session: sellerSession('', '04538-133'), search: '' },
          ctx
        )
      ).rejects.toThrow('region down')
      expect(ctx.clients.commerce.checkout.region).toHaveBeenCalledWith(
        expect.objectContaining({ postalCode: '04538-133' })
      )
    })
  })

  it('sends the synthetic CEP along with the browser coordinates', async () => {
    const ctx = context()
    const geoCoordinates = { latitude: -23.5, longitude: -46.6 }

    const result = await validateSession(
      null,
      { session: { ...unlocated, geoCoordinates }, search: '' },
      ctx
    )

    expect(sent(ctx).get('postalCode')).toBe('01310-000')
    expect(sent(ctx).get('geoCoordinates')).toBe('-46.6,-23.5')
    expect(result).toMatchObject({
      postalCode: null,
      city: 'São Paulo',
      geoCoordinates,
    })
  })

  it.each<
    [
      string,
      {
        discoveryConfig?: Record<string, unknown>
        cookie?: string
        session?: Record<string, unknown>
        setup?: (ctx: any) => void
      },
    ]
  >([
    ['the flag is off', { discoveryConfig: FLAG_OFF }],
    [
      'delivery is mandatory',
      {
        discoveryConfig: {
          deliveryPromise: { ...ON.deliveryPromise, mandatory: true },
        },
      },
    ],
    [
      'the store has a default postal code',
      { discoveryConfig: { ...ON, session: { postalCode: '04538-133' } } },
    ],
    [
      'the session is B2B',
      { session: { b2b: { customerId: 'c1', unitId: 'unit-1' } } },
    ],
    [
      'the token carries a unit id',
      {
        cookie: token({ customerId: 'c1', unitId: 'unit-1' }),
        setup: (ctx) =>
          ctx.clients.commerce.vtexid.validate.mockResolvedValue({
            authStatus: 'Success',
          }),
      },
    ],
    [
      'Checkout does not recognize the CEP',
      {
        setup: (ctx) =>
          ctx.clients.commerce.checkout.address.mockResolvedValue({
            city: '',
          }),
      },
    ],
  ])(
    'sends no postal code and keeps the incoming city when %s',
    async (_, { discoveryConfig, cookie, session: extra, setup }) => {
      const ctx = context({ discoveryConfig, cookie })
      setup?.(ctx)
      const session = { ...unlocated, ...extra }

      const result = await validateSession(null, { session, search: '' }, ctx)

      expect(ctx.clients.commerce.session).toHaveBeenCalledTimes(1)
      expect(sent(ctx).has('postalCode')).toBe(false)
      expect((result ?? session).city).toBeNull()
    }
  )

  it('sets the key from an incoming segment with a zip-code, also with the inference flag off', async () => {
    const ctx = context({
      discoveryConfig: FLAG_OFF,
      cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
    })

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(sent(ctx).has('postalCode')).toBe(false)
    expect(result?.locationKey).toBe(TYPED_KEY)
  })

  it('sets no key for a session with a postal code, even with a zip-code in the segment', async () => {
    const ctx = context({ cookie: `vtex_segment=${segment(TYPED_FACETS)}` })
    sessionManagerSets(ctx, segment(TYPED_FACETS))

    const result = await validateSession(
      null,
      { session: { ...baseSession, postalCode: '04538-133' }, search: '' },
      ctx
    )

    expect(sent(ctx).get('postalCode')).toBe('04538-133')
    expect(result).toHaveProperty('locationKey', null)
  })

  it('sets no key with Delivery Promise off', async () => {
    const ctx = context({
      discoveryConfig: {
        deliveryPromise: {
          enabled: false,
          inferredLocation: { enabled: true },
        },
      },
    })
    sessionManagerSets(ctx, segment(SP_FACETS))

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(sent(ctx).has('postalCode')).toBe(false)
    expect(result).toHaveProperty('locationKey', null)
  })

  it('computes the key from the segment Session Manager left, over the request one', async () => {
    const ctx = context({
      discoveryConfig: FLAG_OFF,
      cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
    })
    sessionManagerSets(ctx, segment(SP_FACETS))

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(result?.locationKey).toBe(SP_KEY)
  })

  it('falls back to the request segment when the stored value is empty', async () => {
    const ctx = context({
      discoveryConfig: FLAG_OFF,
      cookie: `vtex_segment=${segment(TYPED_FACETS)}`,
    })
    sessionManagerSets(ctx, '')

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(ctx.storage.cookies.get('vtex_segment')).toMatchObject({
      value: '',
    })
    expect(result?.locationKey).toBe(TYPED_KEY)
  })

  it.each([
    ['not base64 JSON', 'not-base64!'],
    ['JSON null', Buffer.from('null').toString('base64')],
    ['a JSON string', Buffer.from('"text"').toString('base64')],
  ])(
    'sets no key, without throwing, for a request segment that is %s',
    async (_, value) => {
      const ctx = context({
        discoveryConfig: FLAG_OFF,
        cookie: `vtex_segment=${value}`,
      })

      const result = await validateSession(
        null,
        { session: unlocated, search: '' },
        ctx
      )

      expect(result).toHaveProperty('locationKey', null)
    }
  )

  it('keeps the lookup city and the incoming key when Session Manager fails after an applied inference', async () => {
    const ctx = context({ cookie: `vtex_segment=${segment(SP_FACETS)}` })
    ctx.clients.commerce.session.mockRejectedValue(new Error('session down'))

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(sent(ctx).get('postalCode')).toBe('01310-000')
    expect(result).toMatchObject({
      postalCode: null,
      city: 'São Paulo',
      locationKey: SP_KEY,
    })
  })

  it('neither infers nor sets a key in a context without storage and discoveryConfig', async () => {
    const ctx = makeContext(
      {},
      {
        headers: {
          cookie: `vtex_segment=${segment(SP_FACETS)}`,
          ...CLOUDFRONT,
        },
      }
    )
    ctx.clients.commerce.checkout.address.mockResolvedValue({
      city: 'São Paulo',
    })

    const result = await validateSession(
      null,
      { session: unlocated, search: '' },
      ctx
    )

    expect(ctx.clients.commerce.checkout.address).not.toHaveBeenCalled()
    expect(sent(ctx).has('postalCode')).toBe(false)
    expect(result).toMatchObject({ city: null, locationKey: null })
  })

  it('overwrites an incoming key when the segment has no zip-code', async () => {
    const ctx = context({ discoveryConfig: FLAG_OFF })
    sessionManagerSets(ctx, segment('country=BRA;'))

    const result = await validateSession(
      null,
      { session: { ...baseSession, locationKey: 'stale' }, search: '' },
      ctx
    )

    expect(result).toHaveProperty('locationKey', null)
  })
})

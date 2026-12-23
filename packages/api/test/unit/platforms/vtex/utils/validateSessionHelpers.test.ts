import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Channel } from '../../../../../src/platforms/vtex/utils/channel'

const getAuthCookie = vi.fn(() => '')
const parseJwt = vi.fn(() => null as any)

vi.mock('../../../../../src/platforms/vtex/utils/cookies', async () => {
  const actual = await vi.importActual<
    typeof import('../../../../../src/platforms/vtex/utils/cookies')
  >('../../../../../src/platforms/vtex/utils/cookies')

  return {
    ...actual,
    getAuthCookie: (...args: unknown[]) => getAuthCookie(...args),
    parseJwt: (...args: unknown[]) => parseJwt(...args),
  }
})

const otelLogger = vi.fn()

vi.mock('../../../../../src/observability/telemetry', async () => {
  const actual = await vi.importActual<
    typeof import('../../../../../src/observability/telemetry')
  >('../../../../../src/observability/telemetry')

  return {
    ...actual,
    OTELLogger: (...args: unknown[]) => otelLogger(...args),
  }
})

const {
  buildB2bSession,
  buildMarketingData,
  buildPersonFromProfile,
  buildSessionSearchParams,
  describeInferredLocation,
  getPreciseLocationData,
  INFERENCE_REPORT_RATE,
  lookupPostalCode,
  lookupRegionSellers,
  POSTAL_CODE_LOOKUP,
  reportInferredLocation,
  resetPostalCodeLookups,
  resolveInferredLocation,
  resolveJwtClaims,
  resolveSellerForInferredPostalCode,
  resolveSellerInRegion,
} = await import(
  '../../../../../src/platforms/vtex/utils/validateSessionHelpers'
)

const baseChannel = (salesChannel = '1', seller = ''): Required<Channel> => ({
  salesChannel,
  regionId: '',
  seller,
  hasOnlyDefaultSalesChannel: true,
})

describe('buildSessionSearchParams', () => {
  it('sets sc from search or falls back to channel', () => {
    const fromSearch = buildSessionSearchParams(
      '?sc=4',
      baseChannel('1'),
      '',
      '',
      null,
      'pt-BR'
    )
    expect(fromSearch.get('sc')).toBe('4')
    expect(fromSearch.get('locale')).toBe('pt-BR')

    const fromChannel = buildSessionSearchParams(
      '',
      baseChannel('2'),
      '',
      '',
      null,
      'en-US'
    )
    expect(fromChannel.get('sc')).toBe('2')
  })

  it('drops facets and sets location params', () => {
    const params = buildSessionSearchParams(
      '?facets=category-1&utm_source=ads',
      baseChannel(),
      '01310-100',
      'BRA',
      { latitude: -23.5, longitude: -46.6 },
      'pt-BR'
    )

    expect(params.has('facets')).toBe(false)
    expect(params.get('postalCode')).toBe('01310-100')
    expect(params.get('country')).toBe('BRA')
    expect(params.get('geoCoordinates')).toBe('-46.6,-23.5')
    expect(params.get('utm_source')).toBe('ads')
  })
})

describe('buildMarketingData', () => {
  it('prefers query params over the previous session values', () => {
    const params = new URLSearchParams(
      'utm_campaign=c&utm_medium=m&utm_source=s&utmi_cp=cp&utmi_p=p&utmi_pc=pc'
    )

    expect(
      buildMarketingData(params, {
        utmCampaign: 'old',
        utmMedium: 'old',
        utmSource: 'old',
        utmiCampaign: 'old',
        utmiPage: 'old',
        utmiPart: 'old',
      })
    ).toEqual({
      utmCampaign: 'c',
      utmMedium: 'm',
      utmSource: 's',
      utmiCampaign: 'cp',
      utmiPage: 'p',
      utmiPart: 'pc',
    })
  })

  it('falls back to empty strings when nothing is set', () => {
    expect(buildMarketingData(new URLSearchParams(), null)).toEqual({
      utmCampaign: '',
      utmMedium: '',
      utmSource: '',
      utmiCampaign: '',
      utmiPage: '',
      utmiPart: '',
    })
  })
})

describe('buildPersonFromProfile', () => {
  it('returns null without a profile id', () => {
    expect(buildPersonFromProfile(null)).toBeNull()
    expect(buildPersonFromProfile({})).toBeNull()
  })

  it('maps profile fields into a Store person', () => {
    expect(
      buildPersonFromProfile({
        id: { value: 'p1' },
        email: { value: 'a@b.com' },
        firstName: { value: 'Ada' },
        lastName: { value: 'Lovelace' },
      })
    ).toEqual({
      id: 'p1',
      email: 'a@b.com',
      givenName: 'Ada',
      familyName: 'Lovelace',
    })
  })
})

describe('buildB2bSession', () => {
  const emptyArgs = {
    authentication: null,
    shopper: null,
    publicData: null,
    profile: null,
    contract: null,
  }

  it('returns null without a unit', () => {
    expect(buildB2bSession(emptyArgs)).toBeNull()
  })

  it('returns null with a contract but no unit', () => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        authentication: {
          customerId: { value: 'cust' },
          unitId: { value: '' },
        },
        customerId: 'cust',
      })
    ).toBeNull()
  })

  it('returns null when the unit is blank', () => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        authentication: {
          customerId: { value: 'cust' },
          unitId: { value: '  ' },
        },
        unitId: ' ',
        customerId: 'cust',
      })
    ).toBeNull()
  })

  it('returns null when the claims are not strings', () => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        unitId: 42 as unknown as string,
        customerId: { id: 'cust' } as unknown as string,
      })
    ).toBeNull()
  })

  it('builds the session from the JWT claims when the session has none', () => {
    expect(
      buildB2bSession({ ...emptyArgs, unitId: 'jwt-unit', customerId: 'jwt' })
    ).toMatchObject({
      isRepresentative: true,
      unitId: 'jwt-unit',
      customerId: 'jwt',
    })
  })

  it('returns null for a unit without a contract', () => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        authentication: { unitId: { value: 'u1' }, customerId: { value: ' ' } },
      })
    ).toBeNull()
  })

  it('does not take the profile id as the contract', () => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        authentication: { unitId: { value: 'u1' } },
        profile: { id: { value: 'shopper-profile' } },
      })
    ).toBeNull()
  })

  it.each([
    [
      'the active contract',
      {
        shopper: { activeContractId: { value: 'active' } },
        authentication: { customerId: { value: 'auth' } },
        customerId: 'jwt',
      },
      'active',
    ],
    [
      'the authentication contract',
      {
        shopper: { activeContractId: { value: '' } },
        authentication: { customerId: { value: 'auth' } },
        customerId: 'jwt',
      },
      'auth',
    ],
    [
      'the JWT claim when the session value is blank',
      {
        authentication: { customerId: { value: '' } },
        customerId: 'jwt',
      },
      'jwt',
    ],
  ])('resolves the contract from %s', (_label, overrides, expected) => {
    expect(
      buildB2bSession({
        ...emptyArgs,
        ...overrides,
        authentication: {
          ...overrides.authentication,
          unitId: { value: 'u1' },
        },
      })?.customerId
    ).toBe(expected)
  })

  it('builds B2B fields from authentication and shopper namespaces', () => {
    expect(
      buildB2bSession({
        authentication: {
          customerId: { value: 'cust' },
          unitName: { value: 'Unit' },
          unitId: { value: 'u1' },
          storeUserEmail: { value: 'rep@vtex.com' },
        },
        shopper: {
          firstName: { value: 'Jane' },
          lastName: { value: 'Doe' },
          organizationManager: { value: true },
        },
        publicData: { postalCode: { value: '12345' } },
        profile: { id: { value: 'p1' } },
        contract: { corporateName: 'Acme' },
        customerId: 'fallback-cust',
        unitId: 'fallback-unit',
      })
    ).toMatchObject({
      isRepresentative: true,
      customerId: 'cust',
      unitName: 'Unit',
      unitId: 'u1',
      firstName: 'Jane',
      lastName: 'Doe',
      userName: 'Jane Doe',
      userEmail: 'rep@vtex.com',
      savedPostalCode: '12345',
      contractName: 'Acme',
      organizationManager: true,
    })
  })

  it('ignores non-string shopper name values', () => {
    const result = buildB2bSession({
      authentication: null,
      shopper: {
        firstName: { value: 123 },
        lastName: { value: null },
      },
      publicData: null,
      profile: null,
      contract: null,
      customerId: 'c',
      unitId: 'u',
    })

    expect(result).toMatchObject({
      firstName: '',
      lastName: '',
      userName: '',
      customerId: 'c',
      unitId: 'u',
    })
  })
})

describe('getPreciseLocationData', () => {
  it('maps checkout address geoCoordinates', async () => {
    const address = vi.fn().mockResolvedValue({
      city: 'São Paulo',
      geoCoordinates: [-46.6, -23.5],
    })
    const clients = { commerce: { checkout: { address } } } as any

    await expect(
      getPreciseLocationData(clients, 'BRA', '01310-100')
    ).resolves.toEqual({
      city: 'São Paulo',
      geoCoordinates: { latitude: -23.5, longitude: -46.6 },
    })
  })

  it('returns null geoCoordinates when the address has none', async () => {
    const clients = {
      commerce: {
        checkout: {
          address: vi
            .fn()
            .mockResolvedValue({ city: 'X', geoCoordinates: null }),
        },
      },
    } as any

    await expect(getPreciseLocationData(clients, 'BRA', '1')).resolves.toEqual({
      city: 'X',
      geoCoordinates: null,
    })
  })

  it('rethrows after logging when address lookup fails', async () => {
    const error = new Error('boom')
    const clients = {
      commerce: {
        checkout: { address: vi.fn().mockRejectedValue(error) },
      },
    } as any
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(getPreciseLocationData(clients, 'BRA', '1')).rejects.toThrow(
      'boom'
    )
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})

describe('lookupPostalCode', () => {
  const HOUR = 60 * 60 * 1_000
  const MINUTE = 60 * 1_000
  const recognized = { status: 'recognized', city: 'São Paulo' }
  const notRecognized = { status: 'notRecognized' }
  const failed = { status: 'failed' }

  const clientsWith = (address: ReturnType<typeof vi.fn>) =>
    ({ commerce: { checkout: { address } } }) as any

  beforeEach(() => {
    // The memory is module state shared by every test in this file
    resetPostalCodeLookups()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the city of a recognized postal code and remembers it for an hour', async () => {
    const address = vi.fn().mockResolvedValue({ city: 'São Paulo' })
    const clients = clientsWith(address)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledWith({
      postalCode: '01310-000',
      country: 'BRA',
    })

    vi.advanceTimersByTime(HOUR)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledTimes(1)
  })

  it('remembers for an hour a postal code Checkout answers without a city', async () => {
    const address = vi.fn().mockResolvedValue({ city: '' })
    const clients = clientsWith(address)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(notRecognized)

    vi.advanceTimersByTime(HOUR)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(notRecognized)
    expect(address).toHaveBeenCalledTimes(1)
  })

  it('looks an answered postal code up again after one hour and one millisecond', async () => {
    const address = vi
      .fn()
      .mockResolvedValueOnce({ city: '' })
      .mockResolvedValueOnce({ city: 'São Paulo' })
    const clients = clientsWith(address)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(notRecognized)

    vi.advanceTimersByTime(HOUR + 1)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledTimes(2)
  })

  it('remembers a rejected lookup as failed for one minute, adding no log of its own', async () => {
    const address = vi
      .fn()
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce({ city: 'São Paulo' })
    const clients = clientsWith(address)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(failed)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    error.mockRestore()
    warn.mockRestore()

    vi.advanceTimersByTime(MINUTE)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(failed)
    expect(address).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledTimes(2)
  })

  it('fails a lookup that Checkout does not settle within 2,000 ms', async () => {
    const address = vi.fn(() => new Promise(() => {}))
    let outcome: unknown

    lookupPostalCode(clientsWith(address), 'BRA', '01310-000').then((value) => {
      outcome = value
    })

    await vi.advanceTimersByTimeAsync(1_999)
    expect(outcome).toBeUndefined()

    await vi.advanceTimersByTimeAsync(1)
    expect(outcome).toEqual(failed)
  })

  it('keeps the failed outcome for its minute when the answer arrives after the limit', async () => {
    const address = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ city: 'São Paulo' }), 3_000)
          )
      )
      .mockResolvedValueOnce({ city: 'São Paulo' })
    const clients = clientsWith(address)

    const lookup = lookupPostalCode(clients, 'BRA', '01310-000')
    await vi.advanceTimersByTimeAsync(2_000)
    await expect(lookup).resolves.toEqual(failed)

    // The late answer arrives and is discarded
    await vi.advanceTimersByTimeAsync(1_000)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(failed)
    expect(address).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(MINUTE)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledTimes(2)
  })

  it('leaves no pending timer when Checkout settles within the limit', async () => {
    const address = vi
      .fn()
      .mockResolvedValueOnce({ city: 'São Paulo' })
      .mockRejectedValueOnce(new Error('unavailable'))
    const clients = clientsWith(address)

    await expect(
      lookupPostalCode(clients, 'BRA', '01310-000')
    ).resolves.toEqual(recognized)
    expect(vi.getTimerCount()).toBe(0)

    await expect(
      lookupPostalCode(clients, 'BRA', '29010-000')
    ).resolves.toEqual(failed)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shares a running lookup between calls for the same postal code', async () => {
    let answer: (value: { city: string }) => void = () => {}
    const address = vi.fn(
      () =>
        new Promise((resolve) => {
          answer = resolve
        })
    )
    const clients = clientsWith(address)

    const first = lookupPostalCode(clients, 'BRA', '01310-000')
    const second = lookupPostalCode(clients, 'BRA', '01310-000')
    answer({ city: 'São Paulo' })

    await expect(first).resolves.toEqual(recognized)
    await expect(second).resolves.toEqual(recognized)
    expect(address).toHaveBeenCalledTimes(1)
  })

  it('looks the same postal code up again under another country', async () => {
    const address = vi.fn().mockResolvedValue({ city: 'São Paulo' })
    const clients = clientsWith(address)

    await lookupPostalCode(clients, 'BRA', '01310-000')
    await lookupPostalCode(clients, 'PRT', '01310-000')

    expect(address).toHaveBeenCalledTimes(2)
    expect(address).toHaveBeenLastCalledWith({
      postalCode: '01310-000',
      country: 'PRT',
    })
  })

  it('forgets the oldest postal code when the memory is full', async () => {
    const { maxEntries } = POSTAL_CODE_LOOKUP
    const address = vi.fn().mockResolvedValue({ city: 'São Paulo' })
    const clients = clientsWith(address)
    const postalCode = (index: number) => String(index).padStart(8, '0')

    for (let index = 0; index <= maxEntries; index++) {
      await lookupPostalCode(clients, 'BRA', postalCode(index))
    }
    expect(address).toHaveBeenCalledTimes(maxEntries + 1)

    // In this order: looking the first up again would evict the second
    await lookupPostalCode(clients, 'BRA', postalCode(1))
    expect(address).toHaveBeenCalledTimes(maxEntries + 1)

    await lookupPostalCode(clients, 'BRA', postalCode(0))
    expect(address).toHaveBeenCalledTimes(maxEntries + 2)
    expect(address).toHaveBeenLastCalledWith({
      postalCode: postalCode(0),
      country: 'BRA',
    })
  })

  it('lets no rejection that arrives after the limit go unhandled', async () => {
    // Real timers, so that Node gets the chance to report the rejection
    vi.useRealTimers()
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)

    try {
      const address = vi.fn(
        () =>
          new Promise((_resolve, reject) =>
            setTimeout(() => reject(new Error('late')), 60)
          )
      )

      await expect(
        lookupPostalCode(clientsWith(address), 'BRA', '01310-000', 20)
      ).resolves.toEqual(failed)

      await new Promise((resolve) => setTimeout(resolve, 100))
      await new Promise((resolve) => setImmediate(resolve))

      expect(address).toHaveBeenCalledTimes(1)
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})

describe('lookupRegionSellers', () => {
  const HOUR = 60 * 60 * 1_000
  const MINUTE = 60 * 1_000

  const clientsWith = (region: ReturnType<typeof vi.fn>) =>
    ({ commerce: { checkout: { region } } }) as any

  beforeEach(() => {
    resetPostalCodeLookups()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('answers the sellers of the region and remembers them for an hour', async () => {
    const region = vi
      .fn()
      .mockResolvedValue([{ id: 'r1', sellers: [{ id: 's1' }, { id: 's2' }] }])
    const clients = clientsWith(region)

    expect(await lookupRegionSellers(clients, 'BRA', '01310-000', '1')).toEqual(
      { status: 'answered', sellerIds: ['s1', 's2'] }
    )
    expect(region).toHaveBeenCalledWith({
      postalCode: '01310-000',
      geoCoordinates: null,
      country: 'BRA',
      salesChannel: '1',
    })

    vi.advanceTimersByTime(HOUR)
    await lookupRegionSellers(clients, 'BRA', '01310-000', '1')
    expect(region).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    await lookupRegionSellers(clients, 'BRA', '01310-000', '1')
    expect(region).toHaveBeenCalledTimes(2)
  })

  it('answers no sellers for a postal code outside every region', async () => {
    const clients = clientsWith(vi.fn().mockResolvedValue([]))

    expect(await lookupRegionSellers(clients, 'BRA', '01310-000', '1')).toEqual(
      { status: 'answered', sellerIds: [] }
    )
  })

  it('remembers a failed lookup for a minute', async () => {
    const region = vi.fn().mockRejectedValue(new Error('region down'))
    const clients = clientsWith(region)

    expect(await lookupRegionSellers(clients, 'BRA', '01310-000', '1')).toEqual(
      { status: 'failed' }
    )

    vi.advanceTimersByTime(MINUTE)
    await lookupRegionSellers(clients, 'BRA', '01310-000', '1')
    expect(region).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    await lookupRegionSellers(clients, 'BRA', '01310-000', '1')
    expect(region).toHaveBeenCalledTimes(2)
  })

  it('fails a lookup that passes the time limit', async () => {
    const clients = clientsWith(vi.fn(() => new Promise(() => {})))
    const lookup = lookupRegionSellers(clients, 'BRA', '01310-000', '1')

    await vi.advanceTimersByTimeAsync(POSTAL_CODE_LOOKUP.timeLimitMs)

    expect(await lookup).toEqual({ status: 'failed' })
  })

  it('keeps one memory per sales channel', async () => {
    const region = vi.fn().mockResolvedValue([{ id: 'r1', sellers: [] }])
    const clients = clientsWith(region)

    await lookupRegionSellers(clients, 'BRA', '01310-000', '1')
    await lookupRegionSellers(clients, 'BRA', '01310-000', '2')

    expect(region).toHaveBeenCalledTimes(2)
  })
})

describe('resolveSellerForInferredPostalCode', () => {
  const clientsWith = (region: ReturnType<typeof vi.fn>) =>
    ({ commerce: { checkout: { region } } }) as any

  beforeEach(() => {
    resetPostalCodeLookups()
  })

  it('keeps the channel seller the region has', async () => {
    const clients = clientsWith(
      vi.fn().mockResolvedValue([{ id: 'r1', sellers: [{ id: 'seller-a' }] }])
    )

    expect(
      await resolveSellerForInferredPostalCode(
        clients,
        baseChannel('1', 'seller-a'),
        '01310-000',
        'BRA',
        '1'
      )
    ).toBe('seller-a')
  })

  it('drops the channel seller the region does not have', async () => {
    const clients = clientsWith(
      vi.fn().mockResolvedValue([{ id: 'r1', sellers: [{ id: 'seller-b' }] }])
    )

    expect(
      await resolveSellerForInferredPostalCode(
        clients,
        baseChannel('1', 'seller-a'),
        '01310-000',
        'BRA',
        '1'
      )
    ).toBeUndefined()
  })

  it('keeps the channel seller when the lookup fails', async () => {
    const clients = clientsWith(vi.fn().mockRejectedValue(new Error('down')))

    expect(
      await resolveSellerForInferredPostalCode(
        clients,
        baseChannel('1', 'seller-a'),
        '01310-000',
        'BRA',
        '1'
      )
    ).toBe('seller-a')
  })

  it('does not ask for a region when the channel has no seller', async () => {
    const region = vi.fn()

    expect(
      await resolveSellerForInferredPostalCode(
        clientsWith(region),
        baseChannel('1', ''),
        '01310-000',
        'BRA',
        '1'
      )
    ).toBeUndefined()
    expect(region).not.toHaveBeenCalled()
  })
})

describe('resolveSellerInRegion', () => {
  it('skips the region lookup without a seller or location', async () => {
    const region = vi.fn()
    const clients = { commerce: { checkout: { region } } } as any

    await expect(
      resolveSellerInRegion(clients, baseChannel(), '', null, 'BRA', '1')
    ).resolves.toBeUndefined()
    expect(region).not.toHaveBeenCalled()
  })

  it('returns the matching seller id from region data', async () => {
    const region = vi.fn().mockResolvedValue([
      {
        sellers: [{ id: '1' }, { id: 'seller-a' }],
      },
    ])
    const clients = { commerce: { checkout: { region } } } as any

    await expect(
      resolveSellerInRegion(
        clients,
        baseChannel('1', 'seller-a'),
        '01310-100',
        null,
        'BRA',
        '1'
      )
    ).resolves.toBe('seller-a')
  })
})

describe('resolveJwtClaims', () => {
  beforeEach(() => {
    getAuthCookie.mockReset()
    parseJwt.mockReset()
    getAuthCookie.mockReturnValue('')
    parseJwt.mockReturnValue(null)
  })

  it('returns empty claims when there is no auth cookie', async () => {
    const validate = vi.fn()
    const clients = { commerce: { vtexid: { validate } } } as any

    await expect(
      resolveJwtClaims(clients, undefined, 'storeframework')
    ).resolves.toEqual({
      customerId: undefined,
      unitId: undefined,
    })
    expect(validate).not.toHaveBeenCalled()
  })

  it('reads claims when VTEX ID validates the JWT', async () => {
    getAuthCookie.mockReturnValue('jwt-token')
    parseJwt.mockReturnValue({
      isRepresentative: true,
      customerId: 'cust-1',
      unitId: 'unit-1',
    })
    const validate = vi.fn().mockResolvedValue({ authStatus: 'Success' })
    const clients = { commerce: { vtexid: { validate } } } as any

    await expect(
      resolveJwtClaims(clients, 'cookie', 'storeframework')
    ).resolves.toEqual({
      customerId: 'cust-1',
      unitId: 'unit-1',
    })
  })

  it('clears claims when VTEX ID validation throws', async () => {
    getAuthCookie.mockReturnValue('jwt-token')
    parseJwt.mockReturnValue({
      isRepresentative: true,
      customerId: 'cust-1',
      unitId: 'unit-1',
    })
    const validate = vi.fn().mockRejectedValue(new Error('invalid'))
    const clients = { commerce: { vtexid: { validate } } } as any
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(
      resolveJwtClaims(clients, 'cookie', 'storeframework')
    ).resolves.toEqual({
      customerId: undefined,
      unitId: undefined,
    })
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('resolveInferredLocation', () => {
  const headers = {
    'cloudfront-viewer-country': 'BR',
    'cloudfront-viewer-postal-code': '01310',
  }
  const configWith = (
    deliveryPromise: Record<string, unknown> = {},
    session: Record<string, unknown> = { postalCode: null }
  ) => ({
    deliveryPromise: {
      enabled: true,
      mandatory: false,
      inferredLocation: { enabled: true },
      ...deliveryPromise,
    },
    session,
  })
  const run = async (
    overrides: {
      config?: Record<string, unknown> | undefined
      headers?: Record<string, string>
      session?: Record<string, unknown>
      unitId?: unknown
      address?: ReturnType<typeof vi.fn>
    } = {}
  ) => {
    const address =
      overrides.address ?? vi.fn().mockResolvedValue({ city: 'São Paulo' })
    const clients = { commerce: { checkout: { address } } } as any
    const result = await resolveInferredLocation({
      clients,
      headers: overrides.headers ?? headers,
      discoveryConfig: 'config' in overrides ? overrides.config : configWith(),
      session: { postalCode: '', country: 'BRA', ...overrides.session },
      unitId: overrides.unitId,
    })

    return { result, address }
  }

  beforeEach(() => {
    resetPostalCodeLookups()
  })

  it('applies the inference in the base case', async () => {
    const { result, address } = await run()

    expect(result).toEqual({
      outcome: 'applied',
      postalCode: '01310-000',
      city: 'São Paulo',
    })
    expect(result).not.toHaveProperty('header')
    expect(address).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['flag off', { inferredLocation: { enabled: false } }],
    ['flag missing', { inferredLocation: undefined }],
  ])('returns null with the %s', async (_name, deliveryPromise) => {
    const { result, address } = await run({
      config: configWith(deliveryPromise),
    })

    expect(result).toBeNull()
    expect(address).not.toHaveBeenCalled()
  })

  it('returns null without a discovery config', async () => {
    const { result, address } = await run({ config: undefined })

    expect(result).toBeNull()
    expect(address).not.toHaveBeenCalled()
  })

  it.each([
    ['deliveryPromiseDisabled', { config: configWith({ enabled: false }) }],
    ['mandatory', { config: configWith({ mandatory: true }) }],
    [
      'defaultPostalCode',
      { config: configWith({}, { postalCode: '04538-132' }) },
    ],
    ['b2b', { session: { b2b: {} } }],
    ['b2b', { unitId: 'u1' }],
    ['noRule', { headers: { ...headers, 'cloudfront-viewer-country': 'US' } }],
    ['headerAbsent', { headers: {} }],
    [
      'headerMalformed',
      { headers: { ...headers, 'cloudfront-viewer-postal-code': '0131' } },
    ],
  ])('reports %s without asking Checkout', async (outcome, overrides) => {
    const { result, address } = await run(overrides)

    expect(result).toEqual({ outcome })
    expect(address).not.toHaveBeenCalled()
  })

  it('reports sessionPostalCode with the header comparison', async () => {
    const { result, address } = await run({
      session: { postalCode: '01310-100' },
    })

    expect(result).toEqual({ outcome: 'sessionPostalCode', header: 'equal' })
    expect(address).not.toHaveBeenCalled()
  })

  it.each(['true', 1])(
    'reports mandatory for the truthy flag %j, as core reads it',
    async (mandatory) => {
      const { result, address } = await run({
        config: configWith({ mandatory }),
      })

      expect(result).toEqual({ outcome: 'mandatory' })
      expect(address).not.toHaveBeenCalled()
    }
  )

  it.each(['true', 1])(
    'keeps the enabling flags strict: %j enables nothing',
    async (value) => {
      const off = await run({
        config: configWith({ inferredLocation: { enabled: value } }),
      })
      const disabled = await run({ config: configWith({ enabled: value }) })

      expect(off.result).toBeNull()
      expect(disabled.result).toEqual({ outcome: 'deliveryPromiseDisabled' })
      expect(off.address).not.toHaveBeenCalled()
      expect(disabled.address).not.toHaveBeenCalled()
    }
  )

  it('checks mandatory before the session postal code and still compares', async () => {
    const { result, address } = await run({
      config: configWith({ mandatory: true }),
      session: { postalCode: '04538-132' },
    })

    expect(result).toEqual({ outcome: 'mandatory', header: 'different' })
    expect(address).not.toHaveBeenCalled()
  })

  it('reports lookupFailed when Checkout rejects', async () => {
    const { result } = await run({
      address: vi.fn().mockRejectedValue(new Error('down')),
    })

    expect(result).toEqual({ outcome: 'lookupFailed' })
  })

  it('reports notRecognized when Checkout answers without a city', async () => {
    const { result } = await run({
      address: vi.fn().mockResolvedValue({ city: '' }),
    })

    expect(result).toEqual({
      outcome: 'notRecognized',
      fallback: 'missing',
    })
  })

  it('uses the fallback CEP when Checkout does not recognize <prefix>-000', async () => {
    const address = vi.fn(async ({ postalCode }) =>
      postalCode === '29010-001' ? { city: 'Vitória' } : { city: '' }
    )
    const { result } = await run({
      headers: {
        ...headers,
        'cloudfront-viewer-postal-code': '29010',
      },
      address,
    })

    expect(result).toEqual({
      outcome: 'applied',
      postalCode: '29010-001',
      city: 'Vitória',
      fallback: 'applied',
    })
    expect(address).toHaveBeenNthCalledWith(1, {
      postalCode: '29010-000',
      country: 'BRA',
    })
    expect(address).toHaveBeenNthCalledWith(2, {
      postalCode: '29010-001',
      country: 'BRA',
    })
  })

  it('uses a nearby valid prefix when the inferred prefix has no CEP range', async () => {
    const address = vi.fn(async ({ postalCode }) =>
      postalCode === '01001-000' ? { city: 'São Paulo' } : { city: '' }
    )
    const { result } = await run({
      headers: {
        ...headers,
        'cloudfront-viewer-postal-code': '01000',
      },
      address,
    })

    expect(result).toEqual({
      outcome: 'applied',
      postalCode: '01001-000',
      city: 'São Paulo',
      fallback: 'applied',
    })
    expect(address).toHaveBeenNthCalledWith(1, {
      postalCode: '01000-000',
      country: 'BRA',
    })
    expect(address).toHaveBeenNthCalledWith(2, {
      postalCode: '01001-000',
      country: 'BRA',
    })
  })

  it('reports lookupFailed when the fallback lookup fails', async () => {
    const address = vi
      .fn()
      .mockResolvedValueOnce({ city: '' })
      .mockRejectedValueOnce(new Error('down'))
    const { result } = await run({
      headers: {
        ...headers,
        'cloudfront-viewer-postal-code': '29010',
      },
      address,
    })

    expect(result).toEqual({
      outcome: 'lookupFailed',
      fallback: 'lookupFailed',
    })
    expect(address).toHaveBeenCalledTimes(2)
  })

  it('reports notRecognized when the fallback is not recognized either', async () => {
    const address = vi.fn().mockResolvedValue({ city: '' })
    const { result } = await run({
      headers: {
        ...headers,
        'cloudfront-viewer-postal-code': '29010',
      },
      address,
    })

    expect(result).toEqual({
      outcome: 'notRecognized',
      fallback: 'notRecognized',
    })
    expect(address).toHaveBeenCalledTimes(2)
  })

  it('remembers the fallback outcome between validations', async () => {
    const address = vi.fn(async ({ postalCode }) =>
      postalCode === '29010-001' ? { city: 'Vitória' } : { city: '' }
    )
    const overrides = {
      headers: {
        ...headers,
        'cloudfront-viewer-postal-code': '29010',
      },
      address,
    }

    const first = await run(overrides)
    const second = await run(overrides)

    expect(first.result).toEqual({
      outcome: 'applied',
      postalCode: '29010-001',
      city: 'Vitória',
      fallback: 'applied',
    })
    expect(second.result).toEqual(first.result)
    expect(address).toHaveBeenCalledTimes(2)
  })
})

describe('reportInferredLocation', () => {
  let warn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    otelLogger.mockClear()
  })

  afterEach(() => {
    warn.mockRestore()
  })

  it('passes the same line to the diagnostics logger', () => {
    reportInferredLocation({ outcome: 'b2b' }, () => 0)

    expect(otelLogger).toHaveBeenCalledTimes(1)
    expect(otelLogger).toHaveBeenCalledWith('warn', '%s', warn.mock.calls[0][0])
  })

  it('writes one JSON line for a sampled validation', () => {
    reportInferredLocation(
      { outcome: 'sessionPostalCode', header: 'equal' },
      () => 0.05
    )

    expect(warn).toHaveBeenCalledTimes(1)
    expect(JSON.parse(warn.mock.calls[0][0] as string)).toEqual({
      event: 'faststore.inferredLocation',
      rate: INFERENCE_REPORT_RATE,
      outcome: 'sessionPostalCode',
      header: 'equal',
    })
    expect(INFERENCE_REPORT_RATE).toBe(0.1)
  })

  it('omits header when absent', () => {
    reportInferredLocation({ outcome: 'b2b' }, () => 0)

    expect(Object.keys(JSON.parse(warn.mock.calls[0][0] as string))).toEqual([
      'event',
      'rate',
      'outcome',
    ])
  })

  it.each([0.1, 0.9])('writes nothing when random returns %s', (value) => {
    reportInferredLocation({ outcome: 'b2b' }, () => value)

    expect(warn).not.toHaveBeenCalled()
    expect(otelLogger).not.toHaveBeenCalled()
  })

  it('never carries the postal code or the city', () => {
    reportInferredLocation(
      { outcome: 'applied', postalCode: '01310-000', city: 'São Paulo' },
      () => 0
    )

    const line = warn.mock.calls[0][0] as string

    expect(line).not.toContain('01310')
    expect(line).not.toContain('São Paulo')
  })
})

describe('describeInferredLocation', () => {
  const config = {
    deliveryPromise: {
      enabled: true,
      mandatory: false,
      inferredLocation: { enabled: true },
    },
    session: { postalCode: null },
  }

  it('exposes the first five digits of the postal header, never the full value', () => {
    const debug = describeInferredLocation({
      headers: {
        'cloudfront-viewer-country': 'BR',
        'cloudfront-viewer-postal-code': '29010-001',
      },
      discoveryConfig: config,
      session: { postalCode: '', country: 'BRA' },
      location: null,
    })

    expect(debug.postalHeaderPrefix).toBe('29010')
    expect(JSON.stringify(debug)).not.toContain('29010-001')
  })

  it('exposes the fallback outcome of the inference', () => {
    const debug = describeInferredLocation({
      headers: { 'cloudfront-viewer-postal-code': '29010' },
      discoveryConfig: config,
      session: { postalCode: '', country: 'BRA' },
      location: { outcome: 'notRecognized', fallback: 'missing' },
    })

    expect(debug.fallbackOutcome).toBe('missing')
  })

  it('leaves the prefix absent when the header has fewer than five digits', () => {
    const debug = describeInferredLocation({
      headers: { 'cloudfront-viewer-postal-code': '2901' },
      discoveryConfig: config,
      session: { postalCode: '', country: 'BRA' },
      location: null,
    })

    expect(debug.postalHeaderPrefix).toBeNull()
  })
})

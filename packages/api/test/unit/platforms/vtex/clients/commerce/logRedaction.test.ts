import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GraphqlVtexContextFactory } from '../../../../../../src/platforms/vtex'
import * as clients from '../../../../../../src/platforms/vtex/clients'
import type { Options } from '../../../../../../src/typings/globals'

const mockFetch = vi.hoisted(() => vi.fn())

vi.mock('isomorphic-unfetch', () => ({
  default: (...args: unknown[]) => mockFetch(...args),
}))

// Stands for shopper data. It has no characters that URL encoding changes, so
// it can be found both in the request URL and in anything logged.
const MARKER = 'piimarker7f3a'

const apiOptions = {
  platform: 'vtex',
  account: 'storeframework',
  environment: 'vtexcommercestable',
  channel: '{"salesChannel":"1"}',
  locale: 'en-US',
  subDomainPrefix: ['www'],
  hideUnavailableItems: false,
  incrementAddress: false,
  flags: {},
} as Options

const contextFactory = await GraphqlVtexContextFactory(apiOptions)

type Clients = ReturnType<typeof clients.getClients>

// Each call puts the marker in its URL, in the query string or in the path.
const calls: Array<[string, (clients: Clients) => Promise<unknown>]> = [
  [
    'oms.listUserOrders (search text and client email)',
    ({ commerce }) =>
      commerce.oms.listUserOrders({
        text: MARKER,
        clientEmail: `${MARKER}@example.com`,
        page: 1,
      }),
  ],
  [
    'licenseManager.getUserByEmail',
    ({ commerce }) =>
      commerce.licenseManager.getUserByEmail({
        email: `${MARKER}@example.com`,
      }),
  ],
  [
    'licenseManager.getUserById',
    ({ commerce }) => commerce.licenseManager.getUserById({ userId: MARKER }),
  ],
  [
    'licenseManager.getUserRoles',
    ({ commerce }) => commerce.licenseManager.getUserRoles({ userId: MARKER }),
  ],
  [
    'licenseManager.isResourceGranted',
    ({ commerce }) =>
      commerce.licenseManager.isResourceGranted({
        userId: MARKER,
        resourceKey: 'buyer_organization_view',
      }),
  ],
  [
    'units.getUnitByUserId',
    ({ commerce }) => commerce.units.getUnitByUserId({ userId: MARKER }),
  ],
  ['profile.addresses', ({ commerce }) => commerce.profile.addresses(MARKER)],
  [
    'masterData.getContractById',
    ({ commerce }) =>
      commerce.masterData.getContractById({ contractId: MARKER }),
  ],
  [
    'masterData.getShopperById',
    ({ commerce }) => commerce.masterData.getShopperById({ userId: MARKER }),
  ],
  [
    'quotes.listUserQuotes (label)',
    ({ commerce }) => commerce.quotes.listUserQuotes({ label: MARKER }),
  ],
  [
    'checkout.region (postal code)',
    ({ commerce }) =>
      commerce.checkout.region({ postalCode: MARKER, country: 'USA' }),
  ],
  [
    'checkout.address',
    ({ commerce }) =>
      commerce.checkout.address({ postalCode: MARKER, country: 'USA' }),
  ],
  [
    'recommendation.recommendations (userId)',
    ({ commerce }) =>
      commerce.recommendation.recommendations({
        campaignVrn: 'campaign-1',
        userId: MARKER,
      }),
  ],
  [
    'recommendation.recommendations (cart products)',
    ({ commerce }) =>
      commerce.recommendation.recommendations({
        campaignVrn: 'campaign-1',
        products: [MARKER],
      }),
  ],
  [
    'checkout.orderForm (cart id)',
    ({ commerce }) => commerce.checkout.orderForm({ id: MARKER }),
  ],
  [
    'checkout.updateOrderFormItems (cart id)',
    ({ commerce }) =>
      commerce.checkout.updateOrderFormItems({ id: MARKER, orderItems: [] }),
  ],
  [
    'checkout.shippingData (cart id)',
    ({ commerce }) =>
      commerce.checkout.shippingData({
        id: MARKER,
        index: 0,
        selectedAddresses: [],
      }),
  ],
  [
    'checkout.marketingData (cart id)',
    ({ commerce }) =>
      commerce.checkout.marketingData({ id: MARKER, marketingData: {} }),
  ],
  [
    'checkout.clientPreferencesData (cart id)',
    ({ commerce }) =>
      commerce.checkout.clientPreferencesData({
        id: MARKER,
        clientPreferencesData: {},
      }),
  ],
  [
    'checkout.clearOrderFormMessages (cart id)',
    ({ commerce }) => commerce.checkout.clearOrderFormMessages({ id: MARKER }),
  ],
  [
    'checkout.setCustomData (cart id)',
    ({ commerce }) =>
      commerce.checkout.setCustomData({
        id: MARKER,
        appId: 'app',
        key: 'key',
        value: 'value',
      }),
  ],
  [
    'orderEntry.getOrderFormItems (cart id)',
    ({ commerce }) =>
      commerce.orderEntry.getOrderFormItems({ orderFormId: MARKER }),
  ],
  [
    'session (postal code)',
    ({ commerce }) => commerce.session(`postalCode=${MARKER}`),
  ],
  [
    'search.pickupPointAvailability (postal code)',
    ({ search }) =>
      search.pickupPointAvailability({ postalCode: MARKER, country: 'USA' }),
  ],
]

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  mockFetch.mockReset()
  // `masterData.getShopperById` needs a store app key.
  vi.stubEnv('FS_DISCOVERY_APP_KEY', 'test-app-key')
  vi.stubEnv('FS_DISCOVERY_APP_TOKEN', 'test-app-token')
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  consoleError.mockRestore()
  vi.unstubAllEnvs()
})

describe('VTEX Commerce failed request logs', () => {
  it.each(calls)('keeps shopper data out of the log of %s', async (_, call) => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      headers: new Headers({ 'content-type': 'application/json' }),
      text: async () => `{"message":"no record for ${MARKER}"}`,
    })

    await expect(
      call(clients.getClients(apiOptions, contextFactory({})))
    ).rejects.toThrow()

    // The marker did reach the request, so the assertion below is meaningful.
    expect(String(mockFetch.mock.calls[0][0])).toContain(MARKER)
    expect(consoleError).toHaveBeenCalled()
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(MARKER)
  })

  it('still logs the endpoint and the status', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers(),
      text: async () => '',
    })

    const { commerce } = clients.getClients(apiOptions, contextFactory({}))

    await expect(
      commerce.oms.listUserOrders({ text: MARKER })
    ).rejects.toThrow()

    const [url, , response] = consoleError.mock.calls[0]
    expect(url).toBe(
      'https://storeframework.vtexcommercestable.com.br/api/oms/user/orders'
    )
    expect(response).toMatchObject({ status: 503 })
  })
})

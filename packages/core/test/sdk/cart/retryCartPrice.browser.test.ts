import { beforeEach, describe, expect, it, vi } from 'vitest'

// The default answer keeps the validations the store runs by itself at import
// time (and between tests) quiet.
const mockRequest = vi.hoisted(() =>
  vi.fn(async () => ({ validateCart: null, validateSession: null }))
)

vi.mock('../../../src/sdk/graphql/request', () => ({
  request: mockRequest,
}))

import { cartStore, retryCartPrice } from '../../../src/sdk/cart'

const offer = (available: boolean) => ({
  seller: { identifier: '1' },
  quantity: 1,
  price: 12,
  priceWithTaxes: 12,
  listPrice: 12,
  listPriceWithTaxes: 12,
  isGift: false,
  priceToken: null,
  priceState: {
    available,
    reasonKey: available ? null : 'PRICE_REQUEST_FAILED',
  },
  itemOffered: {
    sku: 'sku-1',
    name: 'Camera',
    unitMultiplier: 1,
    image: [{ url: 'https://example.com/cam.jpg', alternateName: 'Camera' }],
    brand: { name: 'Brand' },
    isGift: false,
    isVariantOf: {
      productGroupID: 'pg-1',
      name: 'Camera',
      skuVariants: {
        activeVariations: {},
        slugsMap: {},
        availableVariations: {},
      },
    },
    gtin: 'gtin-1',
    additionalProperty: [],
  },
})

const validatedCart = (available: boolean) => ({
  order: {
    orderNumber: 'order-1',
    salesChannel: '1',
    shouldSplitItem: false,
    acceptedOffer: [offer(available)],
  },
  messages: [],
})

const cart = () => ({
  id: 'order-1',
  items: [{ ...offer(false), id: 'line-1' }],
})

// Prices the next cart validations answer, in order. An empty queue answers
// `null`, as an API does when the browser cart is already valid.
let priceAnswers: boolean[] = []

// The next cart validation rejects with this value instead of answering.
let priceFailure: unknown = null

const validationCalls = () =>
  mockRequest.mock.calls.filter(([, variables]) => variables?.cart).length

beforeEach(() => {
  window.localStorage.removeItem('fsPriceMock')
  priceAnswers = []
  priceFailure = null
  mockRequest.mockReset()
  mockRequest.mockImplementation(
    async (_query, variables: { cart?: unknown } | undefined) => {
      if (!variables?.cart) {
        return { validateSession: null }
      }

      if (priceFailure) {
        const failure = priceFailure

        priceFailure = null

        throw failure
      }

      const available = priceAnswers.shift()

      return {
        validateCart: available === undefined ? null : validatedCart(available),
      }
    }
  )
})

// The validated cart replaces the local line, which gives away that the first
// validation landed.
const openCart = async () => {
  cartStore.set(cart())

  await vi.waitFor(() => expect(cartStore.read().items[0]?.id).toBe('sku-1::1'))
}

describe('retryCartPrice', () => {
  it('asks for one more validation and reports the new price state', async () => {
    priceAnswers = [false]
    await openCart()

    expect(cartStore.read().items[0]?.priceState).toEqual({
      available: false,
      reasonKey: 'PRICE_REQUEST_FAILED',
    })

    const before = validationCalls()

    priceAnswers = [true]

    await expect(retryCartPrice('sku-1')).resolves.toBe(true)
    // The queued answer was consumed, so the retry asked the API again.
    expect(priceAnswers).toHaveLength(0)
    expect(validationCalls()).toBeGreaterThan(before)
    expect(cartStore.read().items[0]?.priceState).toEqual({
      available: true,
      reasonKey: null,
    })
  })

  it('reports a price that is still unavailable after the request', async () => {
    priceAnswers = [false]
    await openCart()

    priceAnswers = [false]

    await expect(retryCartPrice('sku-1')).resolves.toBe(false)
    expect(cartStore.read().items[0]?.priceState).toEqual({
      available: false,
      reasonKey: 'PRICE_REQUEST_FAILED',
    })
  })

  it('forwards a failed validation instead of reading a stale price', async () => {
    priceAnswers = [false]
    await openCart()

    priceFailure = { status: 429 }

    await expect(retryCartPrice('sku-1')).rejects.toMatchObject({
      cause: { status: 429 },
    })
  })

  it('counts a mocked failure as a failed retry', async () => {
    priceAnswers = [false]
    await openCart()

    priceAnswers = [true]
    window.localStorage.setItem('fsPriceMock', 'request-error')

    await expect(retryCartPrice('sku-1')).resolves.toBe(false)
  })
})

import { PRICE_REQUEST_FAILED, type CartPriceLine } from './priceLine'

type MockableCartItem = {
  price: number
  priceWithTaxes: number
  priceState?: Exclude<CartPriceLine['priceState'], undefined>
}

export const PRICE_MOCK_NAMES = [
  'missing',
  'unavailable',
  'request-error',
  'gift',
  'priced',
  'pdp-divergence',
] as const

export type PriceMockName = (typeof PRICE_MOCK_NAMES)[number]

const isPriceMockName = (value: string | null): value is PriceMockName =>
  value !== null && (PRICE_MOCK_NAMES as readonly string[]).includes(value)

// Local validation only. In the browser console, then reload:
// localStorage.setItem('fsPriceMock', 'missing')
// localStorage.setItem('fsPriceMock', 'unavailable')
// localStorage.setItem('fsPriceMock', 'request-error')
// localStorage.setItem('fsPriceMock', 'gift')
// localStorage.setItem('fsPriceMock', 'priced')
// localStorage.setItem('fsPriceMock', 'pdp-divergence')
// localStorage.removeItem('fsPriceMock')
export const readPriceMock = (): PriceMockName | null => {
  if (process.env.NODE_ENV === 'production') {
    return null
  }

  if (!globalThis.window) {
    return null
  }

  const value = globalThis.localStorage.getItem('fsPriceMock')

  if (isPriceMockName(value)) {
    return value
  }

  return null
}

const applyOne = <T extends MockableCartItem>(
  item: T,
  mock: PriceMockName
): T => {
  if (mock === 'missing') {
    const { priceState: _priceState, ...rest } = item

    return rest as T
  }

  if (mock === 'unavailable') {
    return {
      ...item,
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUIRES_LOGIN',
      },
    }
  }

  if (mock === 'request-error') {
    return {
      ...item,
      priceState: {
        available: false,
        reasonKey: PRICE_REQUEST_FAILED,
      },
    }
  }

  if (mock === 'gift') {
    return {
      ...item,
      price: 0,
      priceWithTaxes: 0,
      priceState: { available: true, reasonKey: null },
    }
  }

  if (mock === 'pdp-divergence') {
    return item
  }

  return {
    ...item,
    price: item.price > 0 ? item.price : 10,
    priceWithTaxes: item.priceWithTaxes > 0 ? item.priceWithTaxes : 10,
    priceState: { available: true, reasonKey: null },
  }
}

export const applyPriceMock = <T extends MockableCartItem>(
  items: T[],
  mock: PriceMockName | null = readPriceMock()
): T[] => {
  if (!mock) {
    return items
  }

  return items.map((item) => applyOne(item, mock))
}

import { readPriceMock, type PriceMockName } from './priceMock'

const shownPrices = new Map<string, number>()

export const rememberShownPrice = (sku: string, price: number | null) => {
  if (price === null) {
    shownPrices.delete(sku)

    return
  }

  shownPrices.set(sku, price)
}

export const clearShownPrices = () => {
  shownPrices.clear()
}

export const previousShownPrice = (
  sku: string,
  linePrice: number,
  mock: PriceMockName | null = readPriceMock()
): number | undefined => {
  if (mock === 'pdp-divergence') {
    return linePrice + 1
  }

  return shownPrices.get(sku)
}

export const priceChangeNotice = (
  previous: number | null | undefined,
  current: number | null | undefined,
  format: (value: number) => string
): string | null => {
  if (typeof previous !== 'number' || typeof current !== 'number') {
    return null
  }

  if (previous === current) {
    return null
  }

  return `The price changed since the product page: from ${format(previous)} to ${format(current)}.`
}

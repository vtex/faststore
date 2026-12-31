import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { applyPriceMock } from '../../../src/sdk/cart/priceMock'

const item: {
  price: number
  priceWithTaxes: number
  priceState?: { available: boolean; reasonKey: string | null } | null
} = {
  price: 12,
  priceWithTaxes: 14,
  priceState: { available: true, reasonKey: null },
}

describe('price mock', () => {
  it('leaves the item alone when no mock is selected', () => {
    expect(applyPriceMock([item], null)).toEqual([item])
  })

  it('drops priceState for the missing mock', () => {
    expect(applyPriceMock([item], 'missing')[0].priceState).toBeUndefined()
  })

  it('marks the price unavailable', () => {
    expect(applyPriceMock([item], 'unavailable')[0].priceState).toEqual({
      available: false,
      reasonKey: 'PRICE_REQUIRES_LOGIN',
    })
  })

  it('marks a request failure without changing the number', () => {
    expect(applyPriceMock([item], 'request-error')[0]).toEqual({
      ...item,
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUEST_FAILED',
      },
    })
  })

  it('turns the line into an available gift', () => {
    expect(applyPriceMock([item], 'gift')[0]).toMatchObject({
      price: 0,
      priceWithTaxes: 0,
      priceState: { available: true, reasonKey: null },
    })
  })

  it('keeps a positive available price', () => {
    expect(applyPriceMock([item], 'priced')[0]).toMatchObject({
      price: 12,
      priceState: { available: true, reasonKey: null },
    })
  })

  it('leaves the cart line intact for pdp-divergence', () => {
    expect(applyPriceMock([item], 'pdp-divergence')).toEqual([item])
  })

  it('offers pdp-divergence on the dev switch', () => {
    const source = readFileSync(
      join(
        dirname(fileURLToPath(import.meta.url)),
        '../../../src/components/cart/PriceMockSwitch/PriceMockSwitch.tsx'
      ),
      'utf8'
    )

    expect(source).toContain('pdp-divergence')
    expect(source).toContain('request-error')
  })
})

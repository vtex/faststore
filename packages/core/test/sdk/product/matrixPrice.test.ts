import { describe, expect, it } from 'vitest'

import {
  toMatrixVariantPrice,
  variantsForCart,
} from '../../../src/sdk/cart/discoveryPrice'

describe('matrix variant price', () => {
  it('replaces an unavailable price with the login phrase', () => {
    expect(
      toMatrixVariantPrice(
        {
          price: 12,
          priceWithTaxes: 14,
          priceState: {
            available: false,
            reasonKey: 'PRICE_REQUIRES_LOGIN',
          },
        },
        null
      )
    ).toEqual({
      price: 12,
      priceWithTaxes: 14,
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUIRES_LOGIN',
      },
      priceLabel: 'Sign in to see the price',
    })
  })

  it('uses the generic phrase when the reason is empty', () => {
    expect(
      toMatrixVariantPrice(
        {
          price: 12,
          priceWithTaxes: 14,
          priceState: { available: false, reasonKey: '' },
        },
        null
      ).priceLabel
    ).toBe('Calculating')
  })

  it('leaves the label empty when the variant can be bought', () => {
    expect(
      toMatrixVariantPrice(
        {
          price: 12,
          priceWithTaxes: 14,
          priceState: { available: true, reasonKey: null },
        },
        null
      )
    ).toEqual({
      price: 12,
      priceWithTaxes: 14,
      priceState: { available: true, reasonKey: null },
      priceLabel: undefined,
    })
  })

  it('keeps only selected variants that can be bought', () => {
    const variants = [
      {
        id: 'unavailable',
        selectedCount: 1,
        priceState: { available: false },
      },
      { id: 'selected', selectedCount: 2, priceState: { available: true } },
      { id: 'idle', selectedCount: 0, priceState: { available: true } },
      { id: 'missing-state', selectedCount: 1 },
    ]

    expect(variantsForCart(variants).map((variant) => variant.id)).toEqual([
      'selected',
      'missing-state',
    ])
  })
})

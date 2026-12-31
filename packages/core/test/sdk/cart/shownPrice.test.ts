import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readPriceMock } from '../../../src/sdk/cart/priceMock'
import {
  clearShownPrices,
  previousShownPrice,
  priceChangeNotice,
  rememberShownPrice,
} from '../../../src/sdk/cart/shownPrice'

const format = (value: number) => `R$ ${value}`

beforeEach(() => {
  clearShownPrices()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('shown price', () => {
  it('stores a number for the sku', () => {
    rememberShownPrice('sku-1', 10)

    expect(previousShownPrice('sku-1', 12, null)).toBe(10)
  })

  it('drops the sku when the stored price is null', () => {
    rememberShownPrice('sku-1', 10)
    rememberShownPrice('sku-1', null)

    expect(previousShownPrice('sku-1', 12, null)).toBeUndefined()
  })

  it('clears every sku', () => {
    rememberShownPrice('sku-1', 10)
    clearShownPrices()

    expect(previousShownPrice('sku-1', 12, null)).toBeUndefined()
  })

  it('returns no phrase when the numbers match', () => {
    expect(priceChangeNotice(10, 10, format)).toBeNull()
  })

  it('returns no phrase when a number is missing', () => {
    expect(priceChangeNotice(undefined, 12, format)).toBeNull()
    expect(priceChangeNotice(10, undefined, format)).toBeNull()
  })

  it('formats both values in the phrase', () => {
    expect(priceChangeNotice(10, 12, format)).toBe(
      'The price changed since the product page: from R$ 10 to R$ 12.'
    )
  })

  it('adds one to the line price under pdp-divergence even when the map has that price', () => {
    rememberShownPrice('sku-1', 12)

    expect(previousShownPrice('sku-1', 12, 'pdp-divergence')).toBe(13)
  })

  it('returns null from readPriceMock in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => 'pdp-divergence',
      },
    })

    expect(readPriceMock()).toBeNull()
  })

  it('returns null from readPriceMock without window even when storage has pdp-divergence', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubGlobal('localStorage', {
      getItem: () => 'pdp-divergence',
    })

    expect(typeof window).toBe('undefined')
    expect(readPriceMock()).toBeNull()
  })

  it('does not mention browser storage', () => {
    const source = readFileSync(
      join(
        dirname(fileURLToPath(import.meta.url)),
        '../../../src/sdk/cart/shownPrice.ts'
      ),
      'utf8'
    )

    expect(source).not.toContain('localStorage')
    expect(source).not.toContain('sessionStorage')
  })
})

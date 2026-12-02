import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const coreRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..')

const read = (path: string) => readFileSync(join(coreRoot, path), 'utf8')

const priceStateSelection =
  /priceState\s*\{[^}]*\bavailable\b[^}]*\breasonKey\b[^}]*\}/

const between = (source: string, start: string) => {
  const index = source.indexOf(start)

  expect(index).toBeGreaterThanOrEqual(0)

  return source.slice(index)
}

describe('discovery priceState selections', () => {
  it('asks for available and reasonKey on the product summary', () => {
    const fragment = between(
      read('src/components/product/ProductCard/ProductCard.tsx'),
      'fragment ProductSummary_product'
    )

    expect(fragment).toMatch(priceStateSelection)
    expect(fragment).not.toMatch(/priceAffectingParams/)
  })

  it('asks for available and reasonKey on the SKU matrix fragment', () => {
    const fragment = between(
      read('src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx'),
      'fragment ProductSKUMatrixSidebarFragment_product'
    )

    expect(fragment).toMatch(priceStateSelection)
    expect(fragment).not.toMatch(/priceAffectingParams/)
  })

  it('asks for priceState beside the PDP fragment on the client query', () => {
    const source = read('src/sdk/product/useProductQuery.ts')

    expect(source).toContain('...ProductDetailsFragment_product')
    expect(source).toMatch(priceStateSelection)
    expect(source).not.toMatch(/priceAffectingParams/)
  })

  it('keeps priceState off the static query, the PDP fragment, and the offer client', () => {
    const serverQuery = between(
      read('src/pages/[slug]/p.tsx'),
      'query ServerProductQuery'
    )
    const detailsFragment = between(
      read('src/components/sections/ProductDetails/ProductDetails.tsx'),
      'fragment ProductDetailsFragment_product'
    )

    expect(serverQuery).not.toMatch(/priceState/)
    expect(detailsFragment).not.toMatch(/priceState/)

    for (const file of [
      'src/sdk/offer/index.ts',
      'src/sdk/offer/fetcher.ts',
      'src/sdk/offer/enhance.ts',
      'src/sdk/offer/aggregate.ts',
      'src/sdk/offer/sort.ts',
    ]) {
      expect(read(file)).not.toMatch(/priceState/)
    }
  })
})

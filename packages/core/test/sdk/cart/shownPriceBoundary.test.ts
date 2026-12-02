import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const coreRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..')

const read = (path: string) => readFileSync(join(coreRoot, path), 'utf8')

const rememberedNames = [
  'shownPrice',
  'previousShownPrice',
  'rememberShownPrice',
  'priceChangeNotice',
]

describe('shown price boundary', () => {
  it('keeps the checkout button disabled only while the cart validates', () => {
    expect(read('src/sdk/cart/useCheckoutButton.ts')).toMatch(
      /disabled:\s*isValidating/
    )
    expect(read('src/components/cart/CartSidebar/CartSidebar.tsx')).toContain(
      '{...btnProps}'
    )
  })

  it('returns the cart line fields from acceptedOffer', () => {
    const source = read('src/sdk/cart/index.ts')
    const start = source.indexOf('acceptedOffer: cart.items.map')

    expect(start).toBeGreaterThanOrEqual(0)

    const returned = source.indexOf('return {', start)
    const body = source.slice(returned, source.indexOf('}', returned))

    for (const key of [
      'price',
      'listPrice',
      'seller',
      'quantity',
      'priceToken',
      'itemOffered',
    ]) {
      expect(body).toContain(key)
    }
  })

  it('remembers the shown price only from the PDP slot', () => {
    expect(
      read('src/components/ui/ProductDetails/ProductDetailsSettings.tsx')
    ).toContain('rememberShownPrice')

    for (const path of [
      'src/components/product/ProductCard/ProductCard.tsx',
      'src/components/search/SearchProductItem/SearchProductItem.tsx',
      'src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx',
      'src/components/ui/Gift/Gift.tsx',
    ]) {
      expect(read(path)).not.toContain('rememberShownPrice')
    }
  })

  it('keeps the remembered price out of the payload, checkout, and priceState', () => {
    for (const path of [
      'src/sdk/cart/index.ts',
      'src/sdk/cart/useCheckoutButton.ts',
      'src/components/cart/CartSidebar/CartSidebar.tsx',
      'src/components/ui/Gift/Gift.tsx',
      '../api/src/platforms/vtex/typeDefs/offer.graphql',
    ]) {
      const source = read(path)

      for (const name of rememberedNames) {
        expect(source, `${path} contains ${name}`).not.toContain(name)
      }
    }
  })
})

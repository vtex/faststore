import { render, waitFor } from '@testing-library/react'
import React, { useEffect } from 'react'
import { describe, expect, it } from 'vitest'

import { UIProvider, useSKUMatrix } from '../../../src/hooks'
import SKUMatrix from '../../../src/organisms/SKUMatrix/SKUMatrix'
import SKUMatrixSidebar from '../../../src/organisms/SKUMatrix/SKUMatrixSidebar'

const offer = {
  highPrice: 30,
  lowPrice: 20,
  lowPriceWithTaxes: 20,
  offerCount: 1,
  priceCurrency: 'BRL',
  offers: [
    {
      listPrice: 30,
      listPriceWithTaxes: 30,
      sellingPrice: 20,
      priceCurrency: 'BRL',
      price: 20,
      priceWithTaxes: 20,
      priceValidUntil: '',
      itemCondition: '',
      availability: 'https://schema.org/InStock',
      quantity: 4,
    },
  ],
}

const variants = [
  {
    id: 'unavailable',
    name: 'Unavailable',
    image: { url: 'https://example.com/a.jpg', alternateName: 'Unavailable' },
    inventory: 4,
    availability: 'available',
    price: 20,
    listPrice: 30,
    priceWithTaxes: 20,
    listPriceWithTaxes: 30,
    priceLabel: 'Sign in to see the price',
    priceState: { available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' },
    specifications: {},
    selectedCount: 0,
    offers: offer,
  },
  {
    id: 'available',
    name: 'Available',
    image: { url: 'https://example.com/b.jpg', alternateName: 'Available' },
    inventory: 4,
    availability: 'available',
    price: 25,
    listPrice: 30,
    priceWithTaxes: 25,
    listPriceWithTaxes: 30,
    specifications: {},
    selectedCount: 0,
    offers: offer,
  },
]

function OpenPanel() {
  const { setIsOpen, setAllVariantProducts } = useSKUMatrix()

  useEffect(() => {
    setAllVariantProducts(variants)
    setIsOpen(true)
  }, [setAllVariantProducts, setIsOpen])

  return null
}

describe('SKUMatrixSidebar discovery price', () => {
  it('shows the phrase on an unavailable variant and the number on an available one', async () => {
    render(
      <UIProvider>
        <SKUMatrix>
          <OpenPanel />
          <SKUMatrixSidebar
            title="Camera"
            columns={{
              name: 'Name',
              additionalColumns: [],
              availability: {
                label: 'Stock',
                stockDisplaySettings: 'showStockQuantity',
              },
              price: 'Price',
              quantitySelector: 'Quantity',
            }}
            buyProps={{
              'data-testid': 'buy-button',
              'data-sku': 'matrix',
              'data-seller': '1',
              onClick: () => {},
            }}
            formatter={(price) => String(price)}
          />
        </SKUMatrix>
      </UIProvider>
    )

    await waitFor(() => {
      expect(document.body).toHaveTextContent('Sign in to see the price')
    })

    expect(document.body).toHaveTextContent('25')

    const selectors = document.querySelectorAll('[data-fs-quantity-selector]')
    expect(selectors).toHaveLength(2)
    expect(selectors[0]).toHaveAttribute(
      'data-fs-quantity-selector',
      'disabled'
    )
    expect(selectors[1]).toHaveAttribute('data-fs-quantity-selector', 'true')
  })
})

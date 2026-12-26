import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const buyOnClick = vi.hoisted(() => vi.fn())

vi.mock('next/image', () => ({
  default: (props: { alt?: string }) => <img alt={props.alt ?? ''} />,
}))

vi.mock('src/sdk/product/useFormattedPrice', () => ({
  useFormattedPrice: (price: number) => `R$ ${price}`,
  usePriceFormatter: () => (price: number) => `R$ ${price}`,
}))

vi.mock('src/sdk/product/useProductLink', () => ({
  useProductLink: () => ({
    href: '/camera/p',
    onClick: () => {},
  }),
}))

vi.mock('src/sdk/cart/useBuyButton', () => ({
  useBuyButton: () => ({
    onClick: buyOnClick,
    'data-testid': 'buy-button',
    'data-sku': 'sku-1',
    'data-seller': '1',
  }),
}))

vi.mock('@faststore/ui', async () => {
  const actual =
    await vi.importActual<typeof import('@faststore/ui')>('@faststore/ui')

  return {
    ...actual,
    useSearch: () => ({
      values: { term: 'camera', onSearchSelection: vi.fn() },
    }),
    useUI: () => ({ pushToast: vi.fn() }),
  }
})

vi.mock('src/sdk/overrides/OverrideContext', () => ({
  useOverrideComponents: () => ({
    __experimentalSKUMatrixSidebar: {
      Component: () => null,
      props: {},
    },
  }),
}))

import SearchProductItem from 'src/components/search/SearchProductItem'

const product = ({
  availability = 'https://schema.org/InStock',
  lowPrice = 10,
  price = 10,
  listPrice = 20,
  priceState = {
    available: false,
    reasonKey: 'PRICE_REQUIRES_LOGIN',
  } as { available: boolean; reasonKey?: string | null } | null,
} = {}) =>
  ({
    id: 'p-1',
    slug: 'camera',
    sku: 'sku-1',
    name: 'Camera',
    gtin: 'gtin-1',
    unitMultiplier: 1,
    brand: { name: 'Brand', brandName: 'Brand' },
    isVariantOf: {
      name: 'Camera',
      productGroupID: 'pg-1',
      skuVariants: {
        allVariantsByName: {},
        activeVariations: {},
        slugsMap: {},
        availableVariations: {},
      },
    },
    image: [{ url: 'https://example.com/cam.jpg', alternateName: 'Camera' }],
    additionalProperty: [],
    offers: {
      lowPrice,
      lowPriceWithTaxes: lowPrice,
      offers: [
        {
          availability,
          price,
          priceWithTaxes: price,
          listPrice,
          listPriceWithTaxes: listPrice,
          quantity: 2,
          priceToken: 'token',
          priceState,
          seller: { identifier: '1' },
        },
      ],
    },
  }) as never

const quickOrderSettings = {
  quickOrder: true,
  outOfStockLabel: 'Out of stock',
  skuMatrix: {
    triggerButtonLabel: 'Choose',
    columns: {
      name: 'Name',
      additionalColumns: [],
      availability: {
        label: 'Stock',
        stockDisplaySettings: 'showStockQuantity',
      },
      price: 'Price',
      quantitySelector: 'Qty',
    },
  },
} as never

const renderItem = (value = product()) =>
  render(
    <SearchProductItem
      product={value}
      index={0}
      quickOrderSettings={quickOrderSettings}
    />
  )

beforeEach(() => {
  buyOnClick.mockClear()
  window.localStorage.removeItem('fsPriceMock')
})

describe('SearchProductItem discovery price', () => {
  it('shows the phrase, an empty list price, and a disabled add button', () => {
    renderItem()

    expect(screen.getByText('Sign in to see the price')).toBeInTheDocument()
    const listPrice = screen.getByTestId('list-price')
    expect(listPrice).not.toHaveTextContent('R$')
    expect(listPrice).not.toHaveTextContent('Sign in to see the price')
    expect(listPrice).not.toHaveTextContent('Calculating')

    const button = screen.getByRole('button', {
      name: 'Add product to cart',
      hidden: true,
    })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(buyOnClick).not.toHaveBeenCalled()
  })

  it('keeps the price block empty for a zero price, as before the phrase work', () => {
    renderItem(
      product({
        lowPrice: 0,
        price: 0,
        listPrice: 0,
        priceState: { available: true, reasonKey: null },
      })
    )

    expect(screen.queryByTestId('price')).not.toBeInTheDocument()
    expect(screen.queryByTestId('list-price')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Sign in to see the price')
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Calculating')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Add product to cart',
        hidden: true,
      })
    ).toBeEnabled()
  })

  it('shows the out-of-stock badge and hides the add button', () => {
    renderItem(product({ availability: 'https://schema.org/OutOfStock' }))

    expect(screen.getByText('Out of stock')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'Add product to cart',
        hidden: true,
      })
    ).not.toBeInTheDocument()
  })
})

import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const buyOnClick = vi.hoisted(() => vi.fn())

vi.mock('src/sdk/cart/useBuyButton', () => ({
  useBuyButton: () => ({
    onClick: buyOnClick,
    'data-testid': 'buy-button',
    'data-sku': 'sku-1',
    'data-seller': '1',
  }),
}))

vi.mock('src/sdk/product/useFormattedPrice', () => ({
  useFormattedPrice: (price: number) => `R$ ${price}`,
  usePriceFormatter: () => (price: number) => `R$ ${price}`,
}))

vi.mock('@faststore/ui', async () => {
  const actual =
    await vi.importActual<typeof import('@faststore/ui')>('@faststore/ui')

  return {
    ...actual,
    useUI: () => ({ pushToast: vi.fn() }),
  }
})

vi.mock('src/sdk/overrides/OverrideContext', async () => {
  const ui =
    await vi.importActual<typeof import('@faststore/ui')>('@faststore/ui')
  const { default: NotAvailableButton } = await import(
    'src/components/product/NotAvailableButton'
  )

  return {
    useOverrideComponents: () => ({
      BuyButton: { Component: ui.BuyButton, props: {} },
      ProductPrice: { Component: ui.ProductPrice, props: {} },
      QuantitySelector: { Component: ui.QuantitySelector, props: {} },
      Icon: {
        Component: ({ name }: { name?: string }) => <span>{name}</span>,
        props: { name: 'ShoppingCart' },
      },
      __experimentalNotAvailableButton: {
        Component: NotAvailableButton,
        props: {},
      },
    }),
  }
})

import ProductDetailsSettings from 'src/components/ui/ProductDetails/ProductDetailsSettings'

const product = ({
  availability = 'https://schema.org/InStock',
  price = 10,
  priceWithTaxes = 12,
  listPrice = 20,
  listPriceWithTaxes = 22,
  priceState = {
    available: false,
    reasonKey: 'PRICE_REQUIRES_LOGIN',
  } as { available: boolean; reasonKey?: string | null } | null,
} = {}) =>
  ({
    id: 'p-1',
    sku: 'sku-1',
    gtin: 'gtin-1',
    unitMultiplier: 1,
    name: 'Camera',
    brand: { name: 'Brand' },
    isVariantOf: {
      name: 'Camera',
      productGroupID: 'pg-1',
      skuVariants: null,
    },
    image: [{ url: 'https://example.com/cam.jpg', alternateName: 'Camera' }],
    additionalProperty: [],
    offers: {
      offers: [
        {
          availability,
          price,
          priceWithTaxes,
          listPrice,
          listPriceWithTaxes,
          seller: { identifier: '1' },
          priceToken: 'token',
          quantity: 1,
          priceState,
        },
      ],
    },
  }) as never

const renderSettings = (value = product()) =>
  render(
    <ProductDetailsSettings
      product={value}
      buyButtonTitle="Buy"
      buyButtonIcon={{ alt: 'Buy', icon: 'ShoppingCart' }}
      isValidating={false}
      quantity={1}
      setQuantity={() => {}}
      notAvailableButtonTitle="Unavailable"
    />
  )

beforeEach(() => {
  buyOnClick.mockClear()
  window.localStorage.removeItem('fsPriceMock')
})

describe('ProductDetailsSettings discovery price', () => {
  it('shows the login phrase, an empty list price, and a buy button that does not add', () => {
    renderSettings()

    expect(screen.getByText('Sign in to see the price')).toBeInTheDocument()
    const listPrice = screen.getByTestId('list-price')
    expect(listPrice).not.toHaveTextContent('R$')
    expect(listPrice).not.toHaveTextContent('Sign in to see the price')
    expect(listPrice).not.toHaveTextContent('Calculating')

    const button = screen.getByTestId('buy-button')
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(buyOnClick).not.toHaveBeenCalled()
  })

  it('shows the generic phrase when the reason is empty', () => {
    renderSettings(product({ priceState: { available: false, reasonKey: '' } }))

    expect(screen.getByText('Calculating')).toBeInTheDocument()
    expect(screen.getByTestId('list-price')).not.toHaveTextContent('R$')
    expect(screen.getByTestId('buy-button')).toBeDisabled()
  })

  it('keeps a zero available price and an enabled buy button', () => {
    renderSettings(
      product({
        price: 0,
        priceWithTaxes: 0,
        listPrice: 0,
        listPriceWithTaxes: 0,
        priceState: { available: true, reasonKey: null },
      })
    )

    expect(screen.getByTestId('price')).toHaveTextContent('R$ 0')
    expect(
      screen.queryByText('Sign in to see the price')
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Calculating')).not.toBeInTheDocument()

    const button = screen.getByTestId('buy-button')
    expect(button).toBeEnabled()
    fireEvent.click(button)
    expect(buyOnClick).toHaveBeenCalledTimes(1)
  })

  it('keeps the out-of-stock title and hides the phrase', () => {
    renderSettings(product({ availability: 'https://schema.org/OutOfStock' }))

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.queryByTestId('price')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Sign in to see the price')
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Calculating')).not.toBeInTheDocument()
    expect(screen.queryByTestId('buy-button')).not.toBeInTheDocument()
  })
})

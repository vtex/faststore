import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/router', () => ({
  useRouter: () => ({
    asPath: '/headphone/p',
    locale: 'en-US',
    defaultLocale: 'en-US',
  }),
}))

vi.mock('src/sdk/product/useFormattedPrice', () => ({
  useFormattedPrice: (price: number) => `R$ ${price}`,
  usePriceFormatter: () => (price: number) => `R$ ${price}`,
}))

vi.mock('src/sdk/session', () => ({
  useSession: () => ({
    currency: { code: 'BRL' },
    locale: 'pt-BR',
  }),
}))

vi.mock('src/sdk/cart/useRemoveButton', () => ({
  useRemoveButton: () => ({ 'aria-label': 'Remove' }),
}))

const retryCartPrice = vi.hoisted(() => vi.fn())

vi.mock('src/sdk/cart', () => ({
  cartStore: {
    updateItemQuantity: vi.fn(),
  },
  retryCartPrice,
}))

vi.mock('next/image', () => ({
  default: ({ alt }: { alt?: string }) => <img alt={alt ?? ''} />,
}))

import CartItem from 'src/components/cart/CartItem'
import { clearShownPrices, rememberShownPrice } from 'src/sdk/cart/shownPrice'

const item = (
  priceState?: { available: boolean; reasonKey?: string | null } | null
) =>
  ({
    id: 'line-1',
    quantity: 1,
    price: 12,
    priceWithTaxes: 12,
    listPrice: 12,
    listPriceWithTaxes: 12,
    seller: { identifier: '1' },
    priceState,
    itemOffered: {
      sku: 'sku-1',
      name: 'Camera',
      unitMultiplier: 1,
      image: [{ url: 'https://example.com/cam.jpg', alternateName: 'Camera' }],
      brand: { name: 'Brand' },
      isVariantOf: {
        name: 'Camera',
        productGroupID: 'pg-1',
        skuVariants: {
          activeVariations: {},
        },
      },
    },
  }) as never

const renderItem = (
  priceState?: { available: boolean; reasonKey?: string | null } | null
) => render(<CartItem item={item(priceState)} />)

beforeEach(() => {
  clearShownPrices()
  window.localStorage.removeItem('fsPriceMock')
  window.sessionStorage.clear()
  retryCartPrice.mockReset()
})

describe('CartItem price notice', () => {
  it('shows the phrase and keeps the cart price', () => {
    rememberShownPrice('sku-1', 10)

    renderItem()

    expect(
      screen.getByText(
        'The price changed since the product page: from R$ 10 to R$ 12.'
      )
    ).toBeInTheDocument()
    expect(screen.getByTestId('price')).toHaveTextContent('R$ 12')
  })

  it('omits the phrase when the remembered price matches the line', () => {
    rememberShownPrice('sku-1', 12)

    renderItem()

    expect(screen.queryByText(/The price changed/)).not.toBeInTheDocument()
    expect(
      document.querySelector('[data-fs-cart-item-price-notice]')
    ).not.toBeInTheDocument()
  })

  it('omits the phrase when nothing was remembered', () => {
    renderItem()

    expect(screen.queryByText(/The price changed/)).not.toBeInTheDocument()
  })

  it('omits the phrase when the price is unavailable and shows the login phrase', () => {
    rememberShownPrice('sku-1', 10)

    renderItem({ available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' })

    expect(screen.queryByText(/The price changed/)).not.toBeInTheDocument()
    expect(
      document.querySelector('[data-fs-cart-item-price-unavailable]')
    ).toHaveTextContent('Sign in to see the price')
    expect(screen.queryByTestId('price')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Try again/ })
    ).not.toBeInTheDocument()
    const signIn = screen.getByRole('link', { name: 'Sign in' })
    expect(signIn).toHaveAttribute(
      'href',
      expect.stringContaining('/login?returnUrl=')
    )
    expect(signIn).toHaveAttribute('data-fs-button-variant', 'secondary')
    expect(signIn).toHaveAttribute('data-fs-button-size', 'small')
  })

  it('asks for the cart price again from the notice', async () => {
    retryCartPrice.mockResolvedValue(false)

    renderItem({ available: false, reasonKey: 'PRICE_REQUEST_FAILED' })

    expect(
      screen.getByText('Price temporarily unavailable')
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Sign in' })
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retryCartPrice).toHaveBeenCalledWith('sku-1')
    expect(screen.getByText('Calculating your price…')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Try again/ })
    ).not.toBeInTheDocument()

    await act(async () => {
      await Promise.resolve()
    })

    expect(
      screen.getByRole('button', { name: /Try again in \d+s/ })
    ).toBeDisabled()
  })
})

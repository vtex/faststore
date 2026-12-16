import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const onButtonClick = vi.hoisted(() => vi.fn())

vi.mock('next/image', () => ({
  default: (props: { alt?: string }) => <img alt={props.alt ?? ''} />,
}))

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children?: React.ReactNode
    href?: string
  }) => <a href={href}>{children}</a>,
}))

vi.mock('src/sdk/product/useProductLink', () => ({
  useProductLink: () => ({
    href: '/camera/p',
    onClick: () => {},
  }),
}))

vi.mock('src/sdk/deliveryPromise', () => ({
  useDeliveryPromise: () => ({
    badges: [],
    shouldDisplayDeliveryPromiseBadges: false,
  }),
}))

vi.mock('src/utils/globalSettings', () => ({
  getGlobalSettings: () => undefined,
}))

vi.mock('src/sdk/product/useFormattedPrice', () => ({
  useFormattedPrice: (price: number) => `R$ ${price}`,
  usePriceFormatter: () => (price: number) => `R$ ${price}`,
}))

import ProductCard from 'src/components/product/ProductCard'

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
    isVariantOf: { name: 'Camera', productGroupID: 'pg-1' },
    image: [{ url: 'https://example.com/cam.jpg', alternateName: 'Camera' }],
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
          quantity: 1,
          priceToken: 'token',
          priceState,
          seller: { identifier: '1' },
        },
      ],
    },
  }) as never

const renderCard = (value = product()) =>
  render(
    <ProductCard
      product={value}
      index={0}
      buttonLabel="Add"
      onButtonClick={onButtonClick}
    />
  )

beforeEach(() => {
  onButtonClick.mockClear()
  window.localStorage.removeItem('fsPriceMock')
})

describe('ProductCard discovery price', () => {
  it('shows the phrase, an empty list price, no discount badge, and a disabled button', () => {
    const { container } = renderCard()

    const message = container.querySelector('[data-fs-discovery-price-message]')
    expect(message).toHaveTextContent('Sign in to see the price')
    const listPrice = screen.getByTestId('list-price')
    expect(listPrice).not.toHaveTextContent('R$')
    expect(listPrice).not.toHaveTextContent('Sign in to see the price')
    expect(listPrice).not.toHaveTextContent('Calculating')
    expect(container.querySelector('[data-fs-discount-badge]')).toBeNull()

    const button = screen.getByRole('button', { name: 'Add' })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onButtonClick).not.toHaveBeenCalled()
  })

  it('shows the request failure phrase and keeps the button disabled', () => {
    renderCard(
      product({
        priceState: {
          available: false,
          reasonKey: 'PRICE_REQUEST_FAILED',
        },
      })
    )

    expect(
      screen.getByText("We couldn't calculate the price right now.")
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Try again/ })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
  })

  it('keeps a zero available price and an enabled button', () => {
    renderCard(
      product({
        lowPrice: 0,
        price: 0,
        listPrice: 0,
        priceState: { available: true, reasonKey: null },
      })
    )

    expect(screen.getByTestId('price')).toHaveTextContent('R$ 0')
    expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled()
    expect(
      screen.queryByText('Sign in to see the price')
    ).not.toBeInTheDocument()
  })

  it('hides the price and the phrase when the product is out of stock', () => {
    renderCard(product({ availability: 'https://schema.org/OutOfStock' }))

    expect(screen.queryByTestId('price')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Sign in to see the price')
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add' })
    ).not.toBeInTheDocument()
  })
})

import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const buyOnClick = vi.hoisted(() => vi.fn())

vi.mock('next/router', () => ({
  useRouter: () => ({
    asPath: '/headphone/p',
    locale: 'en-US',
    defaultLocale: 'en-US',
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
import {
  clearShownPrices,
  previousShownPrice,
  rememberShownPrice,
} from 'src/sdk/cart/shownPrice'

const product = ({
  availability = 'https://schema.org/InStock',
  price = 10,
  priceWithTaxes = 12,
  listPrice = 20,
  listPriceWithTaxes = 22,
  unitMultiplier = 1,
  priceState = {
    available: false,
    reasonKey: 'PRICE_REQUIRES_LOGIN',
  } as { available: boolean; reasonKey?: string | null } | null,
} = {}) =>
  ({
    id: 'p-1',
    sku: 'sku-1',
    gtin: 'gtin-1',
    unitMultiplier,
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

const renderSettings = (
  value = product(),
  options: {
    isValidating?: boolean
    taxesConfiguration?: {
      usePriceWithTaxes?: boolean
      taxesLabel?: string
    }
    onRetryPrice?: () => Promise<boolean>
  } = {}
) =>
  render(
    <ProductDetailsSettings
      product={value}
      buyButtonTitle="Buy"
      buyButtonIcon={{ alt: 'Buy', icon: 'ShoppingCart' }}
      isValidating={options.isValidating ?? false}
      quantity={1}
      setQuantity={() => {}}
      notAvailableButtonTitle="Unavailable"
      taxesConfiguration={options.taxesConfiguration}
      onRetryPrice={options.onRetryPrice}
    />
  )

beforeEach(() => {
  buyOnClick.mockClear()
  window.localStorage.removeItem('fsPriceMock')
  window.sessionStorage.clear()
  clearShownPrices()
})

describe('ProductDetailsSettings discovery price', () => {
  it('shows the login phrase with a sign-in link and hides purchase controls', () => {
    const { container } = renderSettings()

    expect(screen.getByText('Sign in to see the price')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      expect.stringContaining('/login?returnUrl=')
    )
    expect(screen.queryByTestId('buy-button')).not.toBeInTheDocument()
    expect(container.querySelector('[data-fs-quantity-selector]')).toBeNull()
  })

  it('shows the request failure phrase and hides purchase controls', () => {
    const { container } = renderSettings(
      product({
        priceState: {
          available: false,
          reasonKey: 'PRICE_REQUEST_FAILED',
        },
      })
    )

    expect(
      screen.getByText(
        "We couldn't calculate a price for this product right now."
      )
    ).toBeInTheDocument()
    expect(screen.queryByTestId('buy-button')).not.toBeInTheDocument()
    expect(container.querySelector('[data-fs-quantity-selector]')).toBeNull()
    expect(
      screen.queryByRole('button', { name: /Try again/ })
    ).not.toBeInTheDocument()
  })

  it('shows the generic phrase when the reason is empty', () => {
    const { container } = renderSettings(
      product({ priceState: { available: false, reasonKey: '' } })
    )

    expect(screen.getByText('Calculating')).toBeInTheDocument()
    expect(screen.queryByTestId('buy-button')).not.toBeInTheDocument()
    expect(container.querySelector('[data-fs-quantity-selector]')).toBeNull()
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

describe('ProductDetailsSettings shown price', () => {
  const available = { available: true, reasonKey: null }

  it('drops a stored number when the slot shows the unavailable phrase', () => {
    rememberShownPrice('sku-1', 10)

    renderSettings()

    expect(previousShownPrice('sku-1', 10, null)).toBeUndefined()
  })

  it('stores 10 when the available price has unit multiplier 1', () => {
    renderSettings(product({ price: 10, priceState: available }))

    expect(previousShownPrice('sku-1', 0, null)).toBe(10)
  })

  it('stores priceWithTaxes when the slot uses taxes', () => {
    renderSettings(
      product({ price: 10, priceWithTaxes: 12, priceState: available }),
      { taxesConfiguration: { usePriceWithTaxes: true } }
    )

    expect(previousShownPrice('sku-1', 0, null)).toBe(12)
  })

  it('stores the price times the unit multiplier', () => {
    renderSettings(
      product({ price: 10, unitMultiplier: 2, priceState: available })
    )

    expect(previousShownPrice('sku-1', 0, null)).toBe(20)
  })

  it('keeps a stored 10 when the product is out of stock', () => {
    rememberShownPrice('sku-1', 10)

    renderSettings(
      product({
        availability: 'https://schema.org/OutOfStock',
        price: 99,
        priceState: available,
      })
    )

    expect(previousShownPrice('sku-1', 0, null)).toBe(10)
  })

  it('keeps a stored 10 while the PDP is validating', () => {
    rememberShownPrice('sku-1', 10)

    renderSettings(product({ price: 99, priceState: available }), {
      isValidating: true,
    })

    expect(previousShownPrice('sku-1', 0, null)).toBe(10)
  })
})

describe('ProductDetailsSettings price retry', () => {
  const requestFailed = () =>
    product({
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUEST_FAILED',
      },
    })

  const flush = () =>
    act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

  it('sends one request per click and holds a two second cooldown', async () => {
    vi.useFakeTimers()

    try {
      const onRetryPrice = vi.fn().mockResolvedValue(false)

      renderSettings(requestFailed(), { onRetryPrice })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(onRetryPrice).toHaveBeenCalledTimes(1)

      await flush()

      const cooling = screen.getByRole('button', { name: 'Try again in 2s' })
      expect(cooling).toBeDisabled()

      fireEvent.click(cooling)
      expect(onRetryPrice).toHaveBeenCalledTimes(1)

      act(() => {
        vi.advanceTimersByTime(2_000)
      })

      expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows the loading label while the request is in flight', async () => {
    let resolveRetry: (available: boolean) => void = () => {}
    const onRetryPrice = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveRetry = resolve
        })
    )

    renderSettings(requestFailed(), { onRetryPrice })

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(screen.getByText('Calculating your price…')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Try again/ })
    ).not.toBeInTheDocument()

    await act(async () => {
      resolveRetry(false)
      await Promise.resolve()
    })
  })

  it('stops after three attempts and reopens after the window', async () => {
    vi.useFakeTimers()

    try {
      const onRetryPrice = vi.fn().mockResolvedValue(false)

      renderSettings(requestFailed(), { onRetryPrice })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      await flush()
      act(() => {
        vi.advanceTimersByTime(2_000)
      })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      await flush()
      act(() => {
        vi.advanceTimersByTime(4_000)
      })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      await flush()

      expect(onRetryPrice).toHaveBeenCalledTimes(3)
      expect(
        screen.getByRole('button', { name: /Try again in \d+s/ })
      ).toBeDisabled()

      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('clears the cooldown when the price becomes available', async () => {
    vi.useFakeTimers()

    try {
      const onRetryPrice = vi.fn().mockResolvedValue(true)

      renderSettings(requestFailed(), { onRetryPrice })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      await flush()

      expect(window.sessionStorage.getItem('fsPriceRetry:sku-1')).toBeNull()
      expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('blocks at once when the upstream rate limits', async () => {
    vi.useFakeTimers()

    try {
      const onRetryPrice = vi.fn().mockRejectedValue({ status: 429 })

      renderSettings(requestFailed(), { onRetryPrice })

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      await flush()

      expect(onRetryPrice).toHaveBeenCalledTimes(1)
      expect(
        screen.getByRole('button', { name: /Try again in \d+s/ })
      ).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('restores the cooldown from the session storage', () => {
    vi.useFakeTimers()

    try {
      const now = Date.now()

      window.sessionStorage.setItem(
        'fsPriceRetry:sku-1',
        JSON.stringify({
          attempts: 2,
          windowStartedAt: now,
          nextRetryAt: now + 4_000,
        })
      )

      renderSettings(requestFailed(), { onRetryPrice: vi.fn() })

      expect(
        screen.getByRole('button', { name: 'Try again in 4s' })
      ).toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })
})

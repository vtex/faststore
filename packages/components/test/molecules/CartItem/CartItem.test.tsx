import { cleanup, render } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { CartItem } from '../../../src/index'

afterEach(() => {
  cleanup()
})

const price = {
  value: 12,
  listPrice: 12,
  formatter: (value: number) => `R$ ${value}`,
}

describe('CartItem price notice', () => {
  it('renders the notice under the actions', () => {
    render(
      <CartItem
        price={price}
        quantity={1}
        notice="The price changed since the product page: from R$ 10 to R$ 12."
      />
    )

    const actions = document.querySelector('[data-fs-cart-item-actions]')
    const notice = document.querySelector('[data-fs-cart-item-price-notice]')

    expect(notice).toBeInTheDocument()
    expect(notice).toHaveTextContent(
      'The price changed since the product page: from R$ 10 to R$ 12.'
    )
    expect(actions?.nextElementSibling).toBe(notice)
  })

  it('omits the notice attribute when there is no notice', () => {
    render(<CartItem price={price} quantity={1} />)

    expect(
      document.querySelector('[data-fs-cart-item-price-notice]')
    ).not.toBeInTheDocument()
  })

  it('replaces the price with the unavailable content under the actions', () => {
    render(
      <CartItem
        price={price}
        quantity={1}
        unavailablePrice={<span>We couldn&apos;t calculate it</span>}
      />
    )

    const actions = document.querySelector('[data-fs-cart-item-actions]')

    expect(document.querySelector('[data-fs-cart-item-prices]')).toBeNull()

    const unavailable = document.querySelector(
      '[data-fs-cart-item-price-unavailable]'
    )

    expect(unavailable).toHaveTextContent("We couldn't calculate it")
    expect(actions).not.toContainElement(unavailable)
    expect(actions?.nextElementSibling).toBe(unavailable)
  })
})

import { render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import storeConfig from 'discovery.config'
import { OrderDetailsContent } from 'src/components/account/orders/OrderDetails/OrderDetailsContent'

/**
 * With the page `main` landmark (`experimental.mainLandmark`) on, the order
 * details content must not be a second `main`.
 */
describe('OrderDetailsContent', () => {
  const experimental = storeConfig.experimental as Record<string, unknown>

  afterEach(() => {
    experimental.mainLandmark = false
  })

  it('renders a main when experimental.mainLandmark is off (default)', () => {
    experimental.mainLandmark = false
    const { container } = render(
      <OrderDetailsContent>
        <p>order content</p>
      </OrderDetailsContent>
    )

    const element = container.querySelector('[data-fs-order-details-content]')

    expect(element?.tagName).toBe('MAIN')
    expect(element?.textContent).toBe('order content')
  })

  it('renders a div when experimental.mainLandmark is on', () => {
    experimental.mainLandmark = true
    const { container } = render(
      <OrderDetailsContent>
        <p>order content</p>
      </OrderDetailsContent>
    )

    const element = container.querySelector('[data-fs-order-details-content]')

    expect(element?.tagName).toBe('DIV')
    expect(element?.textContent).toBe('order content')
    expect(container.querySelectorAll('main')).toHaveLength(0)
  })
})

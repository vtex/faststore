import { act, cleanup, render } from '@testing-library/react'
import React, { Suspense, useLayoutEffect, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { ProductComparison } from '../../../src/index'
import { useProductComparison } from '../../../src/hooks/useProductComparison'

afterEach(() => {
  cleanup()
})

describe('ProductComparisonProvider', () => {
  it('keeps the context value when the parent renders again', () => {
    const values: unknown[] = []

    function Consumer() {
      values.push(useProductComparison())
      return null
    }

    function Parent({ count }: { count: number }) {
      return (
        <ProductComparison data-count={count}>
          <Consumer />
        </ProductComparison>
      )
    }

    const view = render(<Parent count={0} />)
    view.rerender(<Parent count={1} />)

    expect(values).toHaveLength(2)
    expect(values[1]).toBe(values[0])
  })

  it('does not update a Suspense boundary below it while it hydrates', async () => {
    // A boundary that is still hydrating must not receive updates: React
    // throws error 421 and discards its server HTML.
    const products = <div>products</div>
    const page = <Suspense fallback={<div>loading</div>}>{products}</Suspense>

    // Like a gallery that measures the viewport in a layout effect right
    // after hydration, before the boundaries below it hydrate.
    function Gallery() {
      const [isDesktop, setIsDesktop] = useState<boolean>()
      useLayoutEffect(() => {
        setIsDesktop(true)
      }, [])

      return (
        <ProductComparison data-desktop={isDesktop}>{page}</ProductComparison>
      )
    }

    const container = document.createElement('div')
    container.innerHTML = renderToString(<Gallery />)
    document.body.appendChild(container)

    const recoverableErrors: unknown[] = []
    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(container, <Gallery />, {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(recoverableErrors).toEqual([])
    expect(container.textContent).toBe('products')

    act(() => root?.unmount())
    container.remove()
  })
})

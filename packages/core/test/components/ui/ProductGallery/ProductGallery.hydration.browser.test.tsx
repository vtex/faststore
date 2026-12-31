import { act } from '@testing-library/react'
import type React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { search, pageContext } = vi.hoisted(() => {
  const state = { term: null, sort: 'score_desc', selectedFacets: [] }
  const search = {
    pages: [0],
    addNextPage: () => {},
    addPrevPage: () => {},
    itemsPerPage: 12,
    state,
  }
  const pageContext = {
    data: { search: { products: { edges: [] }, facets: [] } },
  }

  return { search, pageContext }
})

vi.mock('@faststore/sdk', () => ({ useSearch: () => search }))
vi.mock('@faststore/ui', () => ({
  useUI: () => ({ openFilter: () => {}, filter: false }),
}))
vi.mock('next-seo', () => ({ NextSeo: () => null }))
vi.mock('next/dynamic', () => ({
  __esModule: true,
  default:
    () =>
    ({ children }: { children?: React.ReactNode }) =>
      children ?? null,
}))
vi.mock('src/components/search/Sort', () => ({
  __esModule: true,
  default: () => null,
}))
vi.mock('src/components/skeletons/ProductGridSkeleton', () => ({
  __esModule: true,
  default: () => <div>loading</div>,
}))
vi.mock('src/sdk/overrides/OverrideContext', () => {
  const passthrough = {
    Component: ({ children }: { children?: React.ReactNode }) => (
      <>{children}</>
    ),
    props: {},
  }

  return {
    useOverrideComponents: () => new Proxy({}, { get: () => passthrough }),
  }
})
vi.mock('src/sdk/overrides/PageProvider', () => ({
  usePage: () => pageContext,
}))
vi.mock('src/sdk/product/useProductsPrefetch', () => ({
  useProductsPrefetch: () => {},
}))
vi.mock('src/sdk/product/useFormattedPrice', () => ({
  useFormattedPrice: () => '',
}))
vi.mock('src/sdk/search/useDelayedFacets', () => ({
  useDelayedFacets: () => [],
}))
vi.mock('src/sdk/search/useDelayedPagination', () => ({
  useDelayedPagination: () => ({ next: false, prev: false }),
}))
vi.mock('src/sdk/search/useFilter', () => ({ useFilter: () => ({}) }))
vi.mock('src/components/ui/ProductGallery/ProductGalleryPage', () => ({
  __esModule: true,
  default: ({ page }: { page: number }) => (
    <div data-testid={`products-page-${page}`}>products</div>
  ),
}))

import ProductGallery from 'src/components/ui/ProductGallery/ProductGallery'

const gallery = () => <ProductGallery filter={{}} />

describe('ProductGallery rendered on the server', () => {
  const innerWidth = window.innerWidth

  beforeEach(() => {
    sessionStorage.clear()
    // `useScreenResize` turns `isDesktop` from undefined to true in a layout
    // effect right after the gallery hydrates.
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 1440,
    })
  })

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: innerWidth,
    })
  })

  it('keeps the server-rendered products when it hydrates', async () => {
    // Silences React's warnings about layout effects on the server and about
    // the recoverable errors this test checks below.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const container = document.createElement('div')
    container.innerHTML = renderToString(gallery())
    document.body.appendChild(container)

    const serverProducts = container.querySelector(
      '[data-testid="products-page-0"]'
    )
    expect(serverProducts).not.toBeNull()

    const recoverableErrors: unknown[] = []

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(container, gallery(), {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })
    consoleError.mockRestore()

    // Updating a page boundary before it hydrates makes React throw error 421
    // and render the page again on the client, replacing the server HTML.
    expect(recoverableErrors).toEqual([])
    expect(container.querySelector('[data-testid="products-page-0"]')).toBe(
      serverProducts
    )
    // The viewport update did reach the gallery.
    expect(
      container.querySelector('[data-fs-product-listing-filters]')
    ).not.toBeNull()

    act(() => root?.unmount())
    container.remove()
  })
})

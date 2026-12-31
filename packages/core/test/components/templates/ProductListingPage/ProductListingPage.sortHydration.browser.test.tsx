import { useSearch } from '@faststore/sdk'
import { act } from '@testing-library/react'
import type React from 'react'
import { startTransition } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { router, applySearchState, rendered } = vi.hoisted(() => ({
  router: {
    asPath: '/office',
    isReady: true,
    isPreview: false,
    locale: undefined as string | undefined,
  },
  applySearchState: vi.fn(),
  rendered: {
    sort: '',
    pages: [] as number[],
    setState: undefined as undefined | ((state: { sort: string }) => void),
  },
}))

vi.mock('next/router', () => ({ useRouter: () => router }))
vi.mock('next-seo', () => ({
  NextSeo: () => null,
  BreadcrumbJsonLd: () => null,
}))
vi.mock('next/head', () => ({ __esModule: true, default: () => null }))
vi.mock('discovery.config', () => ({
  __esModule: true,
  default: { experimental: {}, seo: { title: '', description: '', plp: {} } },
}))
vi.mock('src/sdk/localization/useLocalizationConfig', () => ({
  getStoreURL: () => 'https://store.example/',
}))
vi.mock('src/sdk/localization/LocalizedProductContext', () => ({
  LocalizedProductProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}))
vi.mock('src/sdk/search/state', () => ({
  useApplySearchState: () => applySearchState,
}))
vi.mock('src/utils/localization/hreflang', () => ({
  buildHreflangLinks: () => [],
}))
vi.mock('src/components/ui/Image/loader', () => ({
  faststoreLoader: () => '',
}))
vi.mock(
  'src/components/templates/ProductListingPage/ProductListing',
  async () => {
    const { default: Sort } = await import('src/components/search/Sort')

    function Listing() {
      const { state, pages, setState } = useSearch()
      rendered.sort = state.sort
      rendered.pages = pages
      rendered.setState = setState as typeof rendered.setState

      return <Sort />
    }

    return { __esModule: true, default: Listing }
  }
)

import ProductListingPage, {
  type ProductListingPageProps,
} from 'src/components/templates/ProductListingPage/ProductListingPage'

const page = () => (
  <ProductListingPage
    page={
      {
        settings: { productGallery: { sortBySelection: 'score_desc' } },
      } as ProductListingPageProps['page']
    }
    serverManyProductsVariables={
      {} as ProductListingPageProps['serverManyProductsVariables']
    }
    data={
      {
        collection: {
          seo: { title: 'Office', description: '' },
          meta: { selectedFacets: [{ key: 'category-1', value: 'office' }] },
          breadcrumbList: { itemListElement: [] },
          otherLocales: [],
        },
        search: { metadata: null, products: { edges: [] } },
      } as unknown as ProductListingPageProps['data']
    }
  />
)

/**
 * Opens a static PLP at `query`: the HTML is rendered without the query
 * string, and in the browser Next exposes it in `asPath` before the router is
 * ready, then marks the router ready right after hydration.
 */
async function openStaticPlp(query: string) {
  const html = renderToString(page())

  router.asPath = `/office?${query}`
  router.isReady = false

  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)

  const recoverableErrors: unknown[] = []
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

  let root: ReturnType<typeof hydrateRoot> | undefined
  await act(async () => {
    root = hydrateRoot(container, page(), {
      onRecoverableError: (error) => recoverableErrors.push(error),
    })
  })

  const select = container.querySelector('select') as HTMLSelectElement
  const beforeReady = {
    dom: select.value,
    sort: rendered.sort,
    urlWrites: applySearchState.mock.calls.length,
  }

  router.isReady = true
  await act(async () => {
    startTransition(() => root?.render(page()))
  })
  consoleError.mockRestore()

  const afterReady = {
    dom: select.value,
    sort: rendered.sort,
    pages: rendered.pages,
    urlWrites: applySearchState.mock.calls.length,
  }

  // A change made by the shopper is still written to the URL.
  act(() => rendered.setState?.({ sort: 'name_asc' }))
  const urlAfterChange = applySearchState.mock.lastCall?.[0] as URL | undefined

  act(() => root?.unmount())
  container.remove()

  return { recoverableErrors, beforeReady, afterReady, urlAfterChange }
}

describe('static PLP opened with search params in the URL', () => {
  beforeEach(() => {
    router.asPath = '/office'
    router.isReady = true
    applySearchState.mockClear()
    sessionStorage.clear()
  })

  it('shows the sort from the URL once the router is ready', async () => {
    const { recoverableErrors, beforeReady, afterReady, urlAfterChange } =
      await openStaticPlp('sort=price_asc')

    expect(recoverableErrors).toEqual([])
    // React does not patch a <select> value while hydrating: if the first
    // client render differs from the server HTML, the DOM keeps the server
    // value until the select's props change again.
    expect(beforeReady.dom).toBe(beforeReady.sort)
    // Opening the page leaves the URL as the shopper opened it.
    expect(beforeReady.urlWrites).toBe(0)
    expect(afterReady.urlWrites).toBe(0)
    expect(afterReady.dom).toBe('price_asc')
    expect(afterReady.sort).toBe('price_asc')
    expect(urlAfterChange?.searchParams.get('sort')).toBe('name_asc')
  })

  it('starts the gallery at the page from the URL', async () => {
    const { recoverableErrors, afterReady } = await openStaticPlp('page=2')

    expect(recoverableErrors).toEqual([])
    expect(afterReady.pages).toEqual([2])
    expect(afterReady.urlWrites).toBe(0)
  })
})

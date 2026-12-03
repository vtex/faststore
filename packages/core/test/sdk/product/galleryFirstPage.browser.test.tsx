/**
 * @vitest-environment jsdom
 */
import React, { Suspense } from 'react'
import { act, render } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import useSWR, { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  requestMock: vi.fn(),
  CHANNEL: '{"salesChannel":"1","regionId":""}',
  isServer: false,
}))

vi.mock('../../../src/sdk/graphql/request', () => ({ request: h.requestMock }))
vi.mock('src/sdk/session', () => ({
  sessionStore: { read: () => null, readInitial: () => null },
  useSession: () => ({
    channel: h.CHANNEL,
    locale: 'en-US',
    postalCode: null,
    b2b: null,
    isValidating: false,
  }),
}))
vi.mock('next/router', () => ({
  useRouter: () => ({ locale: undefined, asPath: '/' }),
}))

import { SearchProvider, useSearch } from '@faststore/sdk'
import {
  UseGalleryPageContext,
  useCreateUseGalleryPage,
  useGalleryPage,
} from 'src/sdk/product/usePageProductsQuery'
import { useProductGalleryQuery } from 'src/sdk/product/useProductGalleryQuery'

type Plp = ReturnType<typeof plp>

const plp = (slug: string, sort: string, itemsPerPage: number) => {
  const facets = [
    { key: 'category-1', value: slug },
    { key: 'fuzzy', value: 'auto' },
    { key: 'operator', value: 'and' },
  ]

  return {
    slug,
    sort,
    itemsPerPage,
    facets,
    serverVariables: {
      first: itemsPerPage,
      after: '0',
      sort,
      term: '',
      selectedFacets: [
        ...facets,
        { key: 'channel', value: h.CHANNEL },
        { key: 'locale', value: 'en-US' },
      ],
      sponsoredCount: 3,
    },
    serverData: {
      search: {
        products: {
          pageInfo: { totalCount: 30 },
          edges: Array.from({ length: itemsPerPage }, (_, i) => ({
            node: { id: `${slug}-${i}` },
          })),
        },
        searchId: '',
      },
    },
  }
}

const requests = () =>
  h.requestMock.mock.calls.map(
    ([operation, variables]: [
      { __meta__?: { operationName?: string } },
      {
        first: number
        sort: string
        selectedFacets: Array<{ key: string; value: string }>
      },
    ]) => ({
      operation: operation?.__meta__?.operationName,
      first: variables.first,
      sort: variables.sort,
      category:
        variables.selectedFacets.find((facet) => facet.key === 'category-1')
          ?.value ?? null,
    })
  )

function FirstGalleryPage() {
  const { data } = useGalleryPage(0)
  const first = data?.search?.products?.edges?.[0]?.node?.id

  return <div>{first ?? 'skeleton'}</div>
}

// Same reads ProductListing does: facets/count query and URL sync on mount
function Listing({ page, urls }: { page: Plp; urls: string[] }) {
  const { state, serializedState } = useSearch()
  useProductGalleryQuery({
    term: state.term,
    sort: state.sort,
    selectedFacets: state.selectedFacets,
    itemsPerPage: page.itemsPerPage,
  })

  React.useEffect(() => {
    const url = serializedState()
    urls.push(url.pathname)
  }, [])

  const { useGalleryPage: galleryPage } = useCreateUseGalleryPage({
    initialPages: page.serverData as never,
    serverManyProductsVariables: page.serverVariables as never,
  })

  return (
    <UseGalleryPageContext.Provider value={galleryPage}>
      <Suspense fallback={<div>fallback</div>}>
        <FirstGalleryPage />
      </Suspense>
    </UseGalleryPageContext.Provider>
  )
}

function AppStart({ asPath }: { asPath: string }) {
  const { start } = useSearch()
  // `_app.tsx` calls this during render, only in the browser here
  if (!h.isServer) start(asPath, { itemsPerPage: 12 })
  return null
}

const App = ({
  page,
  urls,
  cache,
}: {
  page: Plp
  urls: string[]
  cache: Map<unknown, unknown>
}) => (
  <SWRConfig value={{ provider: () => cache, dedupingInterval: 0 }}>
    <AppStart asPath={`/${page.slug}`} />
    <SearchProvider
      key={page.slug}
      base={`/${page.slug}`}
      itemsPerPage={page.itemsPerPage}
      sort={page.sort as never}
      term={null}
      selectedFacets={page.facets}
      onChange={(url: URL) => urls.push(url.pathname)}
    >
      <Listing key={page.slug} page={page} urls={urls} />
    </SearchProvider>
  </SWRConfig>
)

describe('first gallery page in the browser', () => {
  beforeEach(() => {
    h.requestMock.mockReset()
    h.requestMock.mockImplementation(async () => ({
      search: {
        products: { pageInfo: { totalCount: 30 }, edges: [] },
        facets: [],
        metadata: { fuzzy: 'auto', logicalOperator: 'and' },
        searchId: '',
      },
    }))
  })

  // Runs first: it needs the SDK's global search store in its initial state.
  it('hydrates the server HTML without errors or requests with stale search state', async () => {
    function WarmUp() {
      useSWR('warm-up', () => 1, {
        suspense: true,
        fallbackData: null,
      } as never)
      return null
    }
    try {
      renderToString(<WarmUp />)
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 0))

    const page = plp('office', 'price_desc', 24)
    const urls: string[] = []

    h.isServer = true
    const html = renderToString(<App page={page} urls={[]} cache={new Map()} />)
    h.isServer = false
    expect(html).toContain('office-0')

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const recoverableErrors: unknown[] = []
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(
        container,
        <App page={page} urls={urls} cache={new Map()} />,
        { onRecoverableError: (error) => recoverableErrors.push(error) }
      )
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })
    consoleError.mockRestore()

    const text = container.textContent
    act(() => root?.unmount())
    container.remove()

    expect(recoverableErrors).toEqual([])
    expect(text).toBe('office-0')
    expect(requests()).toEqual([
      {
        operation: 'ClientProductGalleryQuery',
        first: 24,
        sort: 'price_desc',
        category: 'office',
      },
    ])
    expect(urls.length).toBeGreaterThan(0)
    expect(urls.every((pathname) => pathname === '/office')).toBe(true)
  })

  it('does not request or render the previous PLP state after a client-side navigation', async () => {
    const cache = new Map()
    const urls: string[] = []
    const officePage = plp('office', 'price_desc', 12)
    const kitchenPage = plp('kitchen', 'score_desc', 24)

    let view: ReturnType<typeof render> | undefined
    await act(async () => {
      view = render(<App page={officePage} urls={urls} cache={cache} />)
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    h.requestMock.mockClear()
    urls.length = 0

    await act(async () => {
      view?.rerender(<App page={kitchenPage} urls={urls} cache={cache} />)
    })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(view?.container.textContent).toBe('kitchen-0')
    expect(requests()).toEqual([
      {
        operation: 'ClientProductGalleryQuery',
        first: 24,
        sort: 'score_desc',
        category: 'kitchen',
      },
    ])
    expect(urls.every((pathname) => pathname === '/kitchen')).toBe(true)
  })
})

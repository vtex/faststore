/**
 * @vitest-environment node
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { SWRConfig } from 'swr'
import useSWR from 'swr'
import { beforeAll, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  CHANNEL: '{"salesChannel":"1","regionId":""}',
}))

vi.mock('../../../src/sdk/graphql/request', () => ({ request: vi.fn() }))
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
import { ITEMS_PER_PAGE } from 'src/constants'
import {
  UseGalleryPageContext,
  useCreateUseGalleryPage,
  useGalleryPage,
} from 'src/sdk/product/usePageProductsQuery'

type Page = {
  asPath: string
  base: string
  term: string | null
  sort: string
  itemsPerPage: number
  facets: Array<{ key: string; value: string }>
}

const serverVariables = (page: Page) => ({
  first: page.itemsPerPage,
  after: '0',
  sort: page.sort,
  term: page.term ?? '',
  selectedFacets: [
    ...page.facets,
    { key: 'channel', value: h.CHANNEL },
    { key: 'locale', value: 'en-US' },
  ],
  sponsoredCount: 3,
})

const serverData = (count: number) => ({
  search: {
    products: {
      pageInfo: { totalCount: 30 },
      edges: Array.from({ length: count }, (_, i) => ({
        node: { id: `p${i}` },
      })),
    },
    searchId: '',
  },
})

function FirstGalleryPage() {
  const { data } = useGalleryPage(0)
  const count = data?.search?.products?.edges?.length

  return <div>{count ? `products:${count}` : 'skeleton'}</div>
}

function AppStart({ asPath }: { asPath: string }) {
  // Same call `_app.tsx` makes during render
  const { start } = useSearch()
  start(asPath, { itemsPerPage: ITEMS_PER_PAGE })
  return null
}

function Listing({ page }: { page: Page }) {
  const { useGalleryPage: galleryPage } = useCreateUseGalleryPage({
    initialPages: serverData(page.itemsPerPage) as never,
    serverManyProductsVariables: serverVariables(page) as never,
  })

  return (
    <UseGalleryPageContext.Provider value={galleryPage}>
      <FirstGalleryPage />
    </UseGalleryPageContext.Provider>
  )
}

const renderOnServer = (page: Page) =>
  renderToString(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AppStart asPath={page.asPath} />
      <SearchProvider
        base={page.base}
        itemsPerPage={page.itemsPerPage}
        sort={page.sort as never}
        term={page.term}
        selectedFacets={page.facets}
      >
        <Listing page={page} />
      </SearchProvider>
    </SWRConfig>
  )

describe('first gallery page on the server', () => {
  beforeAll(async () => {
    // With React 18.2, SWR's suspense path suspends once per process on an
    // internal resolved promise. A streaming server render waits for it.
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
  })

  it.each([
    {
      name: 'search page',
      page: {
        asPath: '/s?q=tv&sort=price_desc',
        base: '/s',
        term: 'tv',
        sort: 'price_desc',
        itemsPerPage: 12,
        facets: [
          { key: 'fuzzy', value: 'auto' },
          { key: 'operator', value: 'and' },
        ],
      },
    },
    {
      name: 'PLP',
      page: {
        asPath: '/office',
        base: '/office',
        term: null,
        sort: 'score_desc',
        itemsPerPage: 12,
        facets: [
          { key: 'category-1', value: 'office' },
          { key: 'fuzzy', value: 'auto' },
          { key: 'operator', value: 'and' },
        ],
      },
    },
    {
      name: 'PLP with CMS itemsPerPage and sort',
      page: {
        asPath: '/kitchen',
        base: '/kitchen',
        term: null,
        sort: 'price_asc',
        itemsPerPage: 24,
        facets: [
          { key: 'category-1', value: 'kitchen' },
          { key: 'fuzzy', value: 'auto' },
          { key: 'operator', value: 'and' },
        ],
      },
    },
  ])('renders the server-loaded products for the $name', ({ page }) => {
    expect(renderOnServer(page)).toBe(
      `<div>products:${page.itemsPerPage}</div>`
    )
  })
})

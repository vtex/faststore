/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { nextSeo, router } = vi.hoisted(() => ({
  nextSeo: vi.fn(),
  router: { asPath: '/s?q=', locale: 'en-US' },
}))

vi.mock('next-seo', () => ({
  NextSeo: (props: unknown) => {
    nextSeo(props)
    return null
  },
}))

vi.mock('next/router', () => ({
  useRouter: () => router,
}))

vi.mock('@faststore/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@faststore/sdk')>()),
  SearchProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))

vi.mock('@faststore/ui', () => ({ SROnly: () => null }))

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    experimental: { enableSearchSSR: false },
    seo: {
      title: 'Default title',
      description: 'Default description',
      titleTemplate: '%s | Store',
      search: {},
    },
  },
}))

vi.mock('src/sdk/localization/useLocalizationConfig', () => ({
  getStoreURL: () => 'https://store.example/',
}))
vi.mock('src/sdk/search/state', () => ({ useApplySearchState: () => vi.fn() }))
vi.mock('src/components/templates/SearchPage', () => ({
  SearchWrapper: () => null,
}))
vi.mock('src/experimental/searchServerSideFunctions', () => ({
  getStaticProps: vi.fn(),
}))

import SearchPage from 'src/pages/s/index'

type SearchPageProps = React.ComponentProps<typeof SearchPage>

const renderSearchPage = (searchTerm: string) =>
  render(
    <SearchPage
      page={{ settings: {} } as SearchPageProps['page']}
      globalSections={{ sections: [] } as SearchPageProps['globalSections']}
      searchTerm={searchTerm}
    />
  )

describe('Search page SEO', () => {
  beforeEach(() => {
    nextSeo.mockClear()
  })

  it('falls back to the store title for an empty search term', () => {
    router.asPath = '/s?q='
    renderSearchPage('')

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Default title' })
    )
  })

  it('uses the search term as the title', () => {
    router.asPath = '/s?q=shoes'
    renderSearchPage('shoes')

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'shoes' })
    )
  })
})

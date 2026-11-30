/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { nextSeo } = vi.hoisted(() => ({ nextSeo: vi.fn() }))

vi.mock('next-seo', () => ({
  NextSeo: (props: unknown) => {
    nextSeo(props)
    return null
  },
  BreadcrumbJsonLd: () => null,
}))

vi.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('next/router', () => ({
  useRouter: () => ({ asPath: '/apparel', locale: 'en-US' }),
}))

vi.mock('@faststore/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@faststore/sdk')>()),
  SearchProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    experimental: {},
    seo: {
      title: 'Default title',
      description: 'Default description',
      titleTemplate: '%s | Store',
      plp: { titleTemplate: '%s | PLP', descriptionTemplate: '' },
    },
  },
}))

vi.mock('src/sdk/localization/useLocalizationConfig', () => ({
  getStoreURL: () => 'https://store.example/',
}))
vi.mock('src/sdk/localization/LocalizedProductContext', () => ({
  LocalizedProductProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))
vi.mock('src/sdk/search/state', () => ({ useApplySearchState: () => vi.fn() }))
vi.mock('src/utils/localization/hreflang', () => ({
  buildHreflangLinks: () => [],
}))
vi.mock('src/components/ui/Image/loader', () => ({
  faststoreLoader: () => '',
}))
vi.mock('src/components/templates/ProductListingPage/ProductListing', () => ({
  __esModule: true,
  default: () => null,
}))

import ProductListingPage, {
  type ProductListingPageProps,
} from 'src/components/templates/ProductListingPage/ProductListingPage'

const renderPlp = (seo: { title: string; description: string }) =>
  render(
    <ProductListingPage
      page={{ settings: {} } as ProductListingPageProps['page']}
      serverManyProductsVariables={
        {} as ProductListingPageProps['serverManyProductsVariables']
      }
      data={
        {
          collection: {
            seo,
            meta: { selectedFacets: [] },
            breadcrumbList: { itemListElement: [] },
            canonicalSlug: 'apparel',
            otherLocales: [],
          },
          search: { metadata: null, products: { edges: [] } },
        } as unknown as ProductListingPageProps['data']
      }
    />
  )

describe('ProductListingPage SEO', () => {
  beforeEach(() => {
    nextSeo.mockClear()
  })

  it('falls back to the store defaults when the collection SEO fields are empty', () => {
    renderPlp({ title: '', description: '' })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Default title',
        description: 'Default description',
        canonical: 'https://store.example/apparel',
      })
    )
  })

  it('uses the collection SEO fields when they are set', () => {
    renderPlp({ title: 'Apparel', description: 'All apparel' })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Apparel',
        description: 'All apparel',
      })
    )
  })
})

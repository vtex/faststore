/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { nextSeo, breadcrumbJsonLd, productJsonLd, Section } = vi.hoisted(
  () => ({
    nextSeo: vi.fn(),
    breadcrumbJsonLd: vi.fn(),
    productJsonLd: vi.fn(),
    Section: () => null,
  })
)

vi.mock('next-seo', () => ({
  NextSeo: (props: unknown) => {
    nextSeo(props)
    return null
  },
  BreadcrumbJsonLd: (props: unknown) => {
    breadcrumbJsonLd(props)
    return null
  },
  ProductJsonLd: (props: unknown) => {
    productJsonLd(props)
    return null
  },
}))

vi.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en-US' }),
}))

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    cms: {},
    experimental: { enableClientOffer: false },
    seo: {
      title: 'Default title',
      description: 'Default description',
      titleTemplate: '%s | Store',
      pdp: { titleTemplate: '%s | PDP', descriptionTemplate: '' },
    },
  },
}))

vi.mock('@faststore/api', () => ({ isNotFoundError: () => false }))
vi.mock('@generated', () => ({ gql: () => ({}) }))
vi.mock('src/server', () => ({ execute: vi.fn() }))
vi.mock('src/sdk/redirects', () => ({ getRedirect: vi.fn() }))
vi.mock('src/server/cms/global', () => ({ injectGlobalSections: vi.fn() }))
vi.mock('src/server/content/service', () => ({ contentService: {} }))
vi.mock('src/components/cms/GlobalSections', () => ({
  getGlobalSectionsData: vi.fn(),
}))
vi.mock('src/utils/localization/bindingPaths', () => ({
  getChannelForLocale: vi.fn(),
}))
vi.mock('src/utils/localization/hreflang', () => ({
  buildHreflangLinks: () => [],
}))
vi.mock('src/utils/productJsonLd', () => ({
  toProductJsonLdIdentifiers: () => ({}),
  toProductJsonLdOffer: vi.fn(),
}))

vi.mock('src/sdk/localization/useLocalizationConfig', () => ({
  getStoreURL: () => 'https://store.example/',
}))
vi.mock('src/sdk/session', () => ({
  useSession: () => ({ currency: { code: 'USD' } }),
}))
vi.mock('src/sdk/offer', () => ({ getOfferUrl: vi.fn(), useOffer: vi.fn() }))
vi.mock('src/sdk/product/useProductQuery', () => ({
  useProductQuery: () => ({ data: {}, isValidating: false, error: undefined }),
}))
vi.mock('src/sdk/product/useProductNotFoundRedirect', () => ({
  useProductNotFoundRedirect: () => false,
}))
vi.mock('src/sdk/localization/LocalizedProductContext', () => ({
  LocalizedProductProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))
vi.mock('src/sdk/overrides/PageProvider', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('src/components/cms/RenderSections', () => ({
  __esModule: true,
  default: () => null,
}))

vi.mock('src/components/cms/global/Components', () => ({
  __esModule: true,
  default: {},
}))
vi.mock('src/components/sections/BannerNewsletter/BannerNewsletter', () => ({
  __esModule: true,
  default: Section,
}))
vi.mock(
  'src/components/sections/BannerText/OverriddenDefaultBannerText',
  () => ({ OverriddenDefaultBannerText: Section })
)
vi.mock(
  'src/components/sections/Breadcrumb/OverriddenDefaultBreadcrumb',
  () => ({ OverriddenDefaultBreadcrumb: Section })
)
vi.mock(
  'src/components/sections/CrossSellingShelf/OverriddenDefaultCrossSellingShelf',
  () => ({ OverriddenDefaultCrossSellingShelf: Section })
)
vi.mock('src/components/sections/Hero/OverriddenDefaultHero', () => ({
  OverriddenDefaultHero: Section,
}))
vi.mock(
  'src/components/sections/Newsletter/OverriddenDefaultNewsletter',
  () => ({ OverriddenDefaultNewsletter: Section })
)
vi.mock(
  'src/components/sections/ProductDetails/OverriddenDefaultProductDetails',
  () => ({ OverriddenDefaultProductDetails: Section })
)
vi.mock(
  'src/components/sections/ProductShelf/OverriddenDefaultProductShelf',
  () => ({ OverriddenDefaultProductShelf: Section })
)
vi.mock('src/components/sections/ProductTiles', () => ({
  __esModule: true,
  default: Section,
}))
vi.mock('src/customizations/src/components', () => ({
  __esModule: true,
  default: {},
}))
vi.mock('src/plugins', () => ({ __esModule: true, default: {} }))

import ProductPage from 'src/pages/[slug]/p'

type ProductPageProps = React.ComponentProps<typeof ProductPage>

const canonical = 'https://store.example/4k-monitor/p'

const renderProductPage = ({
  metaDescription,
  productDescription,
}: {
  metaDescription: string
  productDescription: string
}) =>
  render(
    <ProductPage
      sections={[]}
      settings={{} as ProductPageProps['settings']}
      globalSections={{ sections: [] } as ProductPageProps['globalSections']}
      offers={undefined as unknown as ProductPageProps['offers']}
      meta={{ title: '4K Monitor', description: metaDescription, canonical }}
      data={
        {
          product: {
            id: '1',
            sku: '99',
            name: '4K Monitor',
            description: productDescription,
            brand: { name: 'Brand' },
            image: [
              { url: 'https://img.example/1.jpg', alternateName: 'Front' },
            ],
            offers: { lowPrice: 10, offers: [] },
            isVariantOf: { productGroupID: '1' },
            otherLocales: [],
            breadcrumbList: {
              itemListElement: [
                { item: '/technology/', name: 'Technology', position: 1 },
                { item: '/4k-monitor-99/p', name: '4K Monitor', position: 2 },
              ],
            },
          },
        } as unknown as ProductPageProps['data']
      }
    />
  )

describe('Product page SEO', () => {
  beforeEach(() => {
    nextSeo.mockClear()
    breadcrumbJsonLd.mockClear()
    productJsonLd.mockClear()
  })

  it('uses the product Open Graph type and plain-text descriptions', () => {
    renderProductPage({
      metaDescription: '<p>Sharp &amp; bright screen</p>',
      productDescription:
        '<p>Full <b>description</b> with prote&ccedil;&atilde;o</p>',
    })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Sharp & bright screen',
        canonical,
        openGraph: expect.objectContaining({
          type: 'product',
          url: canonical,
          description: 'Sharp & bright screen',
        }),
      })
    )
    expect(productJsonLd).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Full description with proteção',
      })
    )
  })

  it('falls back to the meta description in the Product JSON-LD', () => {
    renderProductPage({
      metaDescription: 'Sharp screen',
      productDescription: '<p></p>',
    })

    expect(productJsonLd).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Sharp screen' })
    )
  })

  it('points the last breadcrumb item to the canonical URL', () => {
    renderProductPage({ metaDescription: '', productDescription: '' })

    expect(breadcrumbJsonLd).toHaveBeenCalledWith({
      itemListElements: [
        {
          name: 'Technology',
          position: 1,
          item: 'https://store.example/technology/',
        },
        { name: '4K Monitor', position: 2, item: canonical },
      ],
    })
  })
})

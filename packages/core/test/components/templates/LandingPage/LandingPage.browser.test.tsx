/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { nextSeo, siteLinksSearchBox, Section } = vi.hoisted(() => ({
  nextSeo: vi.fn(),
  siteLinksSearchBox: vi.fn(),
  Section: () => null,
}))

vi.mock('next-seo', () => ({
  NextSeo: (props: unknown) => {
    nextSeo(props)
    return null
  },
  SiteLinksSearchBoxJsonLd: (props: unknown) => {
    siteLinksSearchBox(props)
    return null
  },
}))

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en-US' }),
}))

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    cms: {},
    seo: {
      title: 'Default title',
      description: 'Default description',
      titleTemplate: '%s | Store',
    },
  },
}))

vi.mock('src/sdk/localization/useLocalizationConfig', () => ({
  getStoreURL: () => 'https://store.example/',
}))

vi.mock('src/components/cms/RenderSections', () => ({
  __esModule: true,
  default: () => null,
}))

vi.mock('src/sdk/overrides/PageProvider', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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
  () => ({
    OverriddenDefaultBannerText: Section,
  })
)
vi.mock(
  'src/components/sections/CrossSellingShelf/OverriddenDefaultCrossSellingShelf',
  () => ({ OverriddenDefaultCrossSellingShelf: Section })
)
vi.mock('src/components/sections/Hero/OverriddenDefaultHero', () => ({
  OverriddenDefaultHero: Section,
}))
vi.mock('src/components/sections/Incentives', () => ({
  __esModule: true,
  default: Section,
}))
vi.mock(
  'src/components/sections/Newsletter/OverriddenDefaultNewsletter',
  () => ({
    OverriddenDefaultNewsletter: Section,
  })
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
vi.mock('src/sdk/error/MissingContentError/MissingContentError', () => ({
  __esModule: true,
  default: class MissingContentError extends Error {},
}))
vi.mock('src/server/content/service', () => ({ contentService: {} }))

import LandingPage, {
  type LandingPageProps,
} from 'src/components/templates/LandingPage/LandingPage'

const renderLandingPage = (seo: Record<string, unknown>) =>
  render(
    <LandingPage
      slug="summer-sale"
      page={{ sections: [], settings: { seo } } as LandingPageProps['page']}
    />
  )

describe('LandingPage SEO', () => {
  beforeEach(() => {
    nextSeo.mockClear()
    siteLinksSearchBox.mockClear()
  })

  it('falls back to the store defaults and the page URL when CMS SEO fields are empty', () => {
    renderLandingPage({ title: '', description: '', canonical: '' })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Default title',
        description: 'Default description',
        canonical: 'https://store.example/summer-sale',
        openGraph: expect.objectContaining({
          url: 'https://store.example/summer-sale',
          title: 'Default title',
          description: 'Default description',
        }),
      })
    )
  })

  it('uses the CMS canonical for og:url', () => {
    renderLandingPage({
      title: 'Summer sale',
      description: 'Up to 50% off',
      canonical: 'https://store.example/sale',
    })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Summer sale',
        description: 'Up to 50% off',
        canonical: 'https://store.example/sale',
        openGraph: expect.objectContaining({
          url: 'https://store.example/sale',
        }),
      })
    )
  })

  it('does not render the WebSite SearchAction structured data', () => {
    const { container } = renderLandingPage({ title: 'Summer sale' })

    expect(siteLinksSearchBox).not.toHaveBeenCalled()
    expect(
      container.querySelector('script[type="application/ld+json"]')
    ).toBeNull()
  })
})

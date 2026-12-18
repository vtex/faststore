import { jest } from '@jest/globals'

const mockGetSingleContent = jest.fn<(params: any) => Promise<any>>()

jest.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    cms: {
      data: JSON.stringify({
        landingPage: [
          {
            documentId: 'doc-about',
            versionId: 'v-about',
            releaseId: 'r-about',
            settings: { seo: { slug: '/about-us' } },
          },
        ],
      }),
    },
  },
}))

jest.mock('src/server/content/service', () => ({
  contentService: {
    getSingleContent: (params: any) => mockGetSingleContent(params),
  },
}))

// Section components are not needed to resolve the page data.
jest.mock(
  'src/components/sections/BannerNewsletter/BannerNewsletter',
  () => ({})
)
jest.mock(
  'src/components/sections/BannerText/OverriddenDefaultBannerText',
  () => ({})
)
jest.mock(
  'src/components/sections/CrossSellingShelf/OverriddenDefaultCrossSellingShelf',
  () => ({})
)
jest.mock('src/components/sections/Hero/OverriddenDefaultHero', () => ({}))
jest.mock('src/components/sections/Incentives', () => ({}))
jest.mock(
  'src/components/sections/Newsletter/OverriddenDefaultNewsletter',
  () => ({})
)
jest.mock(
  'src/components/sections/ProductShelf/OverriddenDefaultProductShelf',
  () => ({})
)
jest.mock('src/components/sections/ProductTiles', () => ({}))
jest.mock('src/utils/cms', () => ({
  getComponentKey: (_: unknown, name: string) => name,
}))
jest.mock('src/components/cms/RenderSections', () => ({
  __esModule: true,
  default: () => null,
}))
jest.mock('src/components/cms/global/Components', () => ({
  __esModule: true,
  default: {},
}))
jest.mock('src/customizations/src/components', () => ({
  __esModule: true,
  default: {},
}))
jest.mock('src/plugins', () => ({ __esModule: true, default: {} }))
jest.mock('src/sdk/overrides/PageProvider', () => ({
  __esModule: true,
  default: () => null,
}))

import { getLandingPageBySlug } from '../../../../src/components/templates/LandingPage/LandingPage'

describe('getLandingPageBySlug', () => {
  beforeEach(() => {
    mockGetSingleContent.mockReset()
    mockGetSingleContent.mockResolvedValue({ sections: [] })
  })

  it('uses the CMS_DATA entry when the slug matches a landing page', async () => {
    await getLandingPageBySlug('about-us', undefined as any)

    expect(mockGetSingleContent).toHaveBeenCalledTimes(1)
    expect(mockGetSingleContent).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'landingPage',
        documentId: 'doc-about',
        versionId: 'v-about',
        releaseId: 'r-about',
        slug: '/about-us',
      })
    )
  })

  it('falls back to the filtered CMS query when the slug is not in CMS_DATA', async () => {
    await getLandingPageBySlug('some-product-123/646', undefined as any)

    expect(mockGetSingleContent).toHaveBeenCalledTimes(1)
    expect(mockGetSingleContent).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'landingPage',
        slug: 'some-product-123/646',
        filters: { filters: { 'settings.seo.slug': '/some-product-123/646' } },
      })
    )
  })
})

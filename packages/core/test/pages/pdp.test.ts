import { jest } from '@jest/globals'

const mockExecute = jest.fn<(args: any) => Promise<any>>()

jest.mock('discovery.config', () => ({
  __esModule: true,
  default: { experimental: { enableRedirects: false } },
}))
jest.mock('@generated', () => ({ gql: () => 'query' }))
jest.mock('@faststore/api', () => ({
  isNotFoundError: (error: any) => error?.extensions?.type === 'NotFoundError',
}))
jest.mock('src/server', () => ({ execute: (args: any) => mockExecute(args) }))
jest.mock('src/sdk/redirects', () => ({ getRedirect: async () => null }))
jest.mock('src/server/content/service', () => ({ contentService: {} }))
jest.mock('src/server/cms/global', () => ({
  injectGlobalSections: () => ({ sections: [] }),
}))
jest.mock('src/components/cms/GlobalSections', () => ({
  getGlobalSectionsData: () => [
    Promise.resolve({}),
    Promise.resolve({}),
    Promise.resolve({}),
  ],
}))

// UI modules the page imports but getStaticProps does not use.
jest.mock('src/sdk/session', () => ({}))
jest.mock('src/sdk/offer', () => ({}))
jest.mock('src/sdk/product/useProductQuery', () => ({}))
jest.mock('src/sdk/overrides/PageProvider', () => ({}))
jest.mock('src/components/cms/RenderSections', () => ({}))
jest.mock('src/components/cms/global/Components', () => ({}))
jest.mock('src/customizations/src/components', () => ({}))
jest.mock('src/plugins', () => ({}))
jest.mock('src/utils/cms', () => ({
  getComponentKey: (_: unknown, name: string) => name,
}))
jest.mock(
  'src/components/sections/BannerNewsletter/BannerNewsletter',
  () => ({})
)
jest.mock(
  'src/components/sections/BannerText/OverriddenDefaultBannerText',
  () => ({})
)
jest.mock(
  'src/components/sections/Breadcrumb/OverriddenDefaultBreadcrumb',
  () => ({})
)
jest.mock(
  'src/components/sections/CrossSellingShelf/OverriddenDefaultCrossSellingShelf',
  () => ({})
)
jest.mock('src/components/sections/Hero/OverriddenDefaultHero', () => ({}))
jest.mock(
  'src/components/sections/Newsletter/OverriddenDefaultNewsletter',
  () => ({})
)
jest.mock(
  'src/components/sections/ProductDetails/OverriddenDefaultProductDetails',
  () => ({})
)
jest.mock(
  'src/components/sections/ProductShelf/OverriddenDefaultProductShelf',
  () => ({})
)
jest.mock('src/components/sections/ProductTiles', () => ({}))

import storeConfig from 'discovery.config'
import { getStaticProps } from '../../src/pages/[slug]/p'

const run = (slug: string) =>
  getStaticProps({ params: { slug }, previewData: undefined } as any)

describe('[slug]/p getStaticProps', () => {
  beforeEach(() => {
    mockExecute.mockReset()
    mockExecute.mockResolvedValue({
      data: null,
      errors: [{ extensions: { type: 'NotFoundError' } }],
    })
  })

  afterEach(() => {
    delete storeConfig.experimental.revalidate404
  })

  it('revalidates the 404 after 5 minutes by default', async () => {
    const result = await run('new-product-123')

    expect(result).toEqual({ notFound: true, revalidate: 300 })
  })

  it('revalidates the 404 with the configured window', async () => {
    storeConfig.experimental.revalidate404 = 60

    const result = await run('new-product-123')

    expect(result).toEqual({ notFound: true, revalidate: 60 })
  })
})

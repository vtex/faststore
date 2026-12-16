import { jest } from '@jest/globals'

const mockExecute = jest.fn<(args: any) => Promise<any>>()
const mockFetchServerManyProducts = jest.fn<(args: any) => Promise<any>>()
const mockGetRedirect = jest.fn<(args: any) => Promise<any>>()

jest.mock('discovery.config', () => ({
  __esModule: true,
  default: { experimental: { enableRedirects: false }, rewrites: undefined },
}))
jest.mock('@generated', () => ({ gql: () => 'query' }))
jest.mock('src/server', () => ({ execute: (args: any) => mockExecute(args) }))
jest.mock('src/utils/fetchProductGallerySSR', () => ({
  fetchServerManyProducts: (args: any) => mockFetchServerManyProducts(args),
}))
jest.mock('src/sdk/redirects', () => ({
  getRedirect: (args: any) => mockGetRedirect(args),
}))
jest.mock('src/server/content/service', () => ({
  contentService: { getPlpContent: async () => ({ settings: {} }) },
}))
jest.mock('src/components/cms/GlobalSections', () => ({
  __esModule: true,
  default: () => null,
  getGlobalSectionsData: () => [
    Promise.resolve({}),
    Promise.resolve({}),
    Promise.resolve({}),
  ],
}))
jest.mock('src/components/templates/LandingPage', () => ({
  __esModule: true,
  default: () => null,
  getLandingPageBySlug: async () => null,
}))
jest.mock('src/components/templates/ProductListingPage', () => ({
  __esModule: true,
  default: () => null,
}))
jest.mock('src/server/cms/global', () => ({
  injectGlobalSections: () => ({ sections: [] }),
}))
jest.mock('src/utils/dynamicContent', () => ({
  getDynamicContent: async () => ({}),
}))
// Virtual: the workspace package is not built in unit tests.
jest.mock(
  '@faststore/api',
  () => ({
    isNotFoundError: (error: any) =>
      error?.extensions?.type === 'NotFoundError',
  }),
  { virtual: true }
)

import { getStaticProps } from '../../src/pages/[...slug]'

const run = (slug: string[]) =>
  getStaticProps({ params: { slug }, previewData: undefined } as any)

describe('[...slug] getStaticProps', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  beforeEach(() => {
    mockExecute.mockReset()
    mockFetchServerManyProducts.mockReset()
    mockFetchServerManyProducts.mockResolvedValue([{}, {}])
  })

  it('returns 404 without searching products when the slug is not found', async () => {
    mockExecute.mockResolvedValue({
      data: null,
      errors: [{ extensions: { type: 'NotFoundError' } }],
    })

    const result = await run(['some-product-123', '646'])

    expect(result).toEqual({ notFound: true })
    expect(mockFetchServerManyProducts).not.toHaveBeenCalled()
  })

  it('throws without searching products on other collection errors', async () => {
    const error = new Error('catalog down')
    mockExecute.mockResolvedValue({ data: null, errors: [error] })
    jest.spyOn(console, 'error').mockImplementation(() => {})

    await expect(run(['apparel'])).rejects.toBe(error)
    expect(mockFetchServerManyProducts).not.toHaveBeenCalled()
  })

  it('searches products with the collection facets for a valid slug', async () => {
    const selectedFacets = [{ key: 'category-1', value: 'apparel' }]
    mockExecute.mockResolvedValue({
      data: { collection: { meta: { selectedFacets } } },
      errors: [],
    })

    const result: any = await run(['apparel'])

    expect(mockFetchServerManyProducts).toHaveBeenCalledWith(
      expect.objectContaining({ selectedFacets })
    )
    expect(result.props.type).toBe('plp')
  })
})

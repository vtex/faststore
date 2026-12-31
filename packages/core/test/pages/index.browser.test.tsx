/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import type React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { nextSeo, organizationJsonLd } = vi.hoisted(() => ({
  nextSeo: vi.fn(),
  organizationJsonLd: vi.fn(),
}))

vi.mock('next-seo', () => ({
  NextSeo: (props: unknown) => {
    nextSeo(props)
    return null
  },
  OrganizationJsonLd: (props: unknown) => {
    organizationJsonLd(props)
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
    seo: {
      title: 'Default title',
      description: 'Default description',
      titleTemplate: '%s | Store',
      name: 'Default store',
      publisherId: '',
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

vi.mock('src/components/cms/GlobalSections', () => ({
  getGlobalSectionsData: vi.fn(),
}))
vi.mock('src/components/cms/home/Components', () => ({
  __esModule: true,
  default: {},
}))
vi.mock('src/server/cms/global', () => ({ injectGlobalSections: vi.fn() }))
vi.mock('src/server/content/service', () => ({ contentService: {} }))
vi.mock('src/utils/dynamicContent', () => ({ getDynamicContent: vi.fn() }))

import storeConfig from 'discovery.config'
import HomePage from 'src/pages/index'

type HomePageProps = React.ComponentProps<typeof HomePage>

const renderHome = (seo: Record<string, unknown> = {}) =>
  render(
    <HomePage
      page={{ sections: [], settings: { seo } } as HomePageProps['page']}
      globalSections={{ sections: [] } as HomePageProps['globalSections']}
    />
  )

const getWebSiteJsonLd = (container: HTMLElement) => {
  const script = container.querySelector('script[type="application/ld+json"]')

  return JSON.parse(script?.innerHTML ?? 'null')
}

describe('Home page SEO', () => {
  beforeEach(() => {
    nextSeo.mockClear()
    organizationJsonLd.mockClear()
  })

  it('falls back to the store defaults when CMS SEO fields are empty', () => {
    renderHome({ title: '', description: '', canonical: '' })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Default title',
        description: 'Default description',
        canonical: 'https://store.example/',
        openGraph: expect.objectContaining({
          url: 'https://store.example/',
          title: 'Default title',
          description: 'Default description',
        }),
      })
    )
  })

  it('uses the CMS canonical for og:url', () => {
    renderHome({
      title: 'CMS title',
      description: 'CMS description',
      canonical: 'https://store.example/home',
    })

    expect(nextSeo).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'CMS title',
        canonical: 'https://store.example/home',
        openGraph: expect.objectContaining({
          url: 'https://store.example/home',
          title: 'CMS title',
          description: 'CMS description',
        }),
      })
    )
  })

  it('renders WebSite structured data without the sitelinks search box', () => {
    const { container } = renderHome({ name: '' })

    expect(getWebSiteJsonLd(container)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Default store',
      url: 'https://store.example/',
    })
  })

  it.each([
    ['empty', ''],
    ['blank', '  '],
  ])(
    'links WebSite to the Organization ID when the Publisher ID is %s',
    (_, publisherId) => {
      const { container } = renderHome({
        publisherId,
        organization: { id: ' https://store.example/#organization ' },
      })

      expect(getWebSiteJsonLd(container)).toEqual(
        expect.objectContaining({
          publisher: { '@id': 'https://store.example/#organization' },
        })
      )
      expect(organizationJsonLd).toHaveBeenCalledWith({
        type: 'Organization',
        id: 'https://store.example/#organization',
      })
    }
  )

  it('prefers the Publisher ID over the Organization ID', () => {
    const { container } = renderHome({
      publisherId: 'https://group.example/#organization',
      organization: { id: 'https://store.example/#organization' },
    })

    expect(getWebSiteJsonLd(container).publisher).toEqual({
      '@id': 'https://group.example/#organization',
    })
  })

  it('prefers the configured Publisher ID over the Organization ID', () => {
    storeConfig.seo.publisherId = 'https://group.example/#config'

    try {
      const { container } = renderHome({
        publisherId: ' ',
        organization: { id: 'https://store.example/#organization' },
      })

      expect(getWebSiteJsonLd(container).publisher).toEqual({
        '@id': 'https://group.example/#config',
      })
    } finally {
      storeConfig.seo.publisherId = ''
    }
  })

  it.each([
    ['missing', undefined],
    ['blank', { id: ' ', name: 'Store' }],
  ])('adds no publisher when the Organization ID is %s', (_, organization) => {
    const { container } = renderHome({ organization })

    expect(getWebSiteJsonLd(container)).not.toHaveProperty('publisher')
  })

  it('adds the publisher and escapes markup in CMS values', () => {
    const { container } = renderHome({
      name: '</script><b>Store</b>',
      publisherId: 'https://store.example/#org',
    })

    expect(container.querySelector('b')).toBeNull()
    expect(getWebSiteJsonLd(container)).toEqual(
      expect.objectContaining({
        name: '</script><b>Store</b>',
        publisher: { '@id': 'https://store.example/#org' },
      })
    )
  })

  it.each([
    ['missing', undefined],
    ['an empty object', {}],
    [
      'only cleared fields',
      {
        name: '',
        url: ' ',
        sameAs: [''],
        image: { url: '' },
        address: { streetAddress: '' },
      },
    ],
    ['only filled with fields it does not render', { foundingDate: '1880' }],
    [
      'only filled with image fields it does not render',
      { image: { foo: 'x' } },
    ],
  ])('skips Organization structured data when it is %s', (_, organization) => {
    renderHome({ organization })

    expect(organizationJsonLd).not.toHaveBeenCalled()
  })

  it('renders Organization structured data with only the filled fields', () => {
    renderHome({
      organization: {
        id: '#org',
        name: 'Store',
        url: '',
        image: {},
        address: { addressCountry: 'BR', postalCode: '' },
      },
    })

    expect(organizationJsonLd).toHaveBeenCalledWith({
      type: 'Organization',
      id: '#org',
      name: 'Store',
      address: { addressCountry: 'BR' },
    })
  })

  it('leaves out blank values when other fields are filled', () => {
    renderHome({
      organization: {
        name: 'Store',
        url: ' ',
        sameAs: ['', 'https://social.example/store'],
        address: { addressCountry: 'BR', postalCode: ' ' },
      },
    })

    expect(organizationJsonLd).toHaveBeenCalledWith({
      type: 'Organization',
      name: 'Store',
      sameAs: ['https://social.example/store'],
      address: { addressCountry: 'BR' },
    })
  })

  it('renders the image as a typed ImageObject with its filled fields', () => {
    renderHome({
      organization: {
        image: {
          id: '#logo',
          url: 'https://store.example/logo.png',
          caption: '',
        },
      },
    })

    expect(organizationJsonLd).toHaveBeenCalledWith({
      type: 'Organization',
      image: {
        '@type': 'ImageObject',
        '@id': '#logo',
        url: 'https://store.example/logo.png',
      },
    })
  })
})

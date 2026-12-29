import type { GetStaticProps } from 'next'
import { NextSeo, OrganizationJsonLd } from 'next-seo'
import Head from 'next/head'
import { useRouter } from 'next/router'

import RenderSections from 'src/components/cms/RenderSections'
import type { PageContentType } from 'src/server/cms'

import {
  type GlobalSectionsData,
  getGlobalSectionsData,
} from 'src/components/cms/GlobalSections'
import COMPONENTS from 'src/components/cms/home/Components'
import { getStoreURL } from 'src/sdk/localization/useLocalizationConfig'
import PageProvider from 'src/sdk/overrides/PageProvider'
import { injectGlobalSections } from 'src/server/cms/global'
import type { PreviewData } from 'src/server/content/types'
import { contentService } from 'src/server/content/service'
import { getDynamicContent } from 'src/utils/dynamicContent'
import { hasJsonLdValue, serializeJsonLd } from 'src/utils/jsonLd'
import storeConfig from '../../discovery.config'

type Props = {
  type: 'home'
  page: PageContentType
  globalSections: GlobalSectionsData
  serverData?: unknown
}

function Page({
  page: { sections, settings },
  globalSections: globalSectionsProp,
  serverData,
}: Props) {
  const router = useRouter()
  const { sections: globalSections, settings: globalSettings } =
    globalSectionsProp ?? {}
  const context = {
    data: serverData,
    globalSettings,
  }

  const organization = settings?.seo?.organization
  // The Organization emitted below carries this ID as its `@id`, so falling
  // back to it links WebSite to Organization by reference without filling
  // the same value twice. An explicit Publisher ID still wins, since the
  // publisher can be an organization described elsewhere on the page.
  // Each value is trimmed so a blank field falls through to the next one.
  const publisherId =
    settings?.seo?.publisherId?.trim() ||
    storeConfig.seo.publisherId?.trim() ||
    organization?.id?.trim()
  const titleTemplate =
    settings?.seo?.titleTemplate ??
    storeConfig.seo.titleTemplate ??
    storeConfig.seo.title

  const organizationAddress = Object.entries(
    settings?.seo?.organization?.address ?? {}
  ).reduce(
    (acc, [key, value]) => {
      if (value) {
        acc[key] = value
      }
      return acc
    },
    {} as Record<string, string>
  )

  const organizationJsonLd = {
    ...(organization?.id?.trim() && { id: organization.id.trim() }),
    ...(organization?.url && { url: organization.url }),
    ...(organization?.sameAs?.length && { sameAs: organization.sameAs }),
    ...(organization?.logo && { logo: organization.logo }),
    ...(organization?.name && { name: organization.name }),
    ...(organization?.legalName && { legalName: organization.legalName }),
    ...(organization?.email && { email: organization.email }),
    ...(organization?.telephone && { telephone: organization.telephone }),
    ...(hasJsonLdValue(organization?.image) && {
      image: {
        type: 'ImageObject',
        ...(organization?.image?.url && { url: organization.image.url }),
        ...(organization?.image?.caption && {
          caption: organization.image.caption,
        }),
        ...(organization?.image?.id && { id: organization.image.id }),
      },
    }),
    ...(Object.keys(organizationAddress).length !== 0 && {
      address: organizationAddress,
    }),
  }

  const storeUrl = getStoreURL(router.locale)

  // `||` so empty CMS fields fall back to the store defaults.
  const title = settings?.seo?.title || storeConfig.seo.title
  const description = settings?.seo?.description || storeConfig.seo.description
  const canonical = settings?.seo?.canonical || storeUrl

  // Google uses the WebSite structured data to pick the site name shown in
  // search results. The sitelinks search box (`potentialAction`) is not
  // emitted: Google retired it. next-seo's SiteLinksSearchBoxJsonLd always
  // adds `potentialAction`, so the script is rendered directly.
  // The stable `@id` lets a store's own structured data point at this node
  // (e.g. `isPartOf: { "@id": "https://store.com/#website" }`) instead of
  // declaring a second WebSite.
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${storeUrl.replace(/\/$/, '')}/#website`,
    name: settings?.seo?.name || storeConfig.seo.name,
    url: storeUrl,
    ...(publisherId && { publisher: { '@id': publisherId } }),
  }

  return (
    <>
      {/* SEO */}
      <NextSeo
        title={title}
        description={description}
        titleTemplate={titleTemplate}
        canonical={canonical}
        openGraph={{
          type: 'website',
          url: canonical,
          title,
          description,
        }}
      />
      <Head>
        {/*
          Script content is raw text, so React can't escape it. serializeJsonLd
          escapes `<`, `>` and `&`, so CMS values can't close the tag or inject
          markup.
        */}
        <script
          key="jsonld-website"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd) }}
        />
      </Head>

      {/*
        Only emit Organization when one of the fields it renders has a value.
        A cleared Organization is kept as an empty object, which would
        otherwise render a bare `{"@type":"Organization"}` next to a store's
        own markup.
      */}
      {hasJsonLdValue(organizationJsonLd) && (
        <OrganizationJsonLd type="Organization" {...organizationJsonLd} />
      )}

      {/*
        WARNING: Do not import or render components from any
        other folder than '../components/sections' in here.

        This is necessary to keep the integration with the CMS
        easy and consistent, enabling the change and reorder
        of elements on this page.

        If needed, wrap your component in a <Section /> component
        (not the HTML tag) before rendering it here.
      */}
      <PageProvider context={context}>
        <RenderSections
          globalSections={globalSections}
          sections={sections}
          components={COMPONENTS}
        />
      </PageProvider>
    </>
  )
}

export const getStaticProps: GetStaticProps<
  Props,
  Record<string, string>,
  PreviewData
> = async ({ previewData, locale }) => {
  const contentContext = { previewData, locale }
  const [
    globalSectionsPromise,
    globalSectionsHeaderPromise,
    globalSectionsFooterPromise,
  ] = getGlobalSectionsData(contentContext)
  const serverDataPromise = getDynamicContent({ pageType: 'home' })

  let cmsPage = null
  if (storeConfig.cms.data) {
    const cmsData = JSON.parse(storeConfig.cms.data)
    cmsPage = cmsData['home'][0]
  }

  const pagePromise = cmsPage
    ? contentService.getSingleContent<PageContentType>({
        ...contentContext,
        contentType: 'home',
        documentId: cmsPage.documentId,
        versionId: cmsPage.versionId,
        releaseId: cmsPage.releaseId,
        locale,
      })
    : contentService.getSingleContent<PageContentType>({
        ...contentContext,
        contentType: 'home',
      })

  const [
    page,
    globalSections,
    globalSectionsHeader,
    globalSectionsFooter,
    serverData,
  ] = await Promise.all([
    pagePromise,
    globalSectionsPromise,
    globalSectionsHeaderPromise,
    globalSectionsFooterPromise,
    serverDataPromise,
  ])

  const globalSectionsResult = injectGlobalSections({
    globalSections,
    globalSectionsHeader,
    globalSectionsFooter,
  })

  return {
    props: {
      type: 'home',
      page,
      globalSections: globalSectionsResult,
      serverData,
    },
  }
}

export default Page

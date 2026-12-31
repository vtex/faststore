import type { GetStaticProps } from 'next'
import { NextSeo, OrganizationJsonLd } from 'next-seo'
import Head from 'next/head'
import type { ComponentProps } from 'react'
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
import {
  hasJsonLdValue,
  pickJsonLdValues,
  serializeJsonLd,
} from 'src/utils/jsonLd'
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

  // Blank CMS values are left out, so a cleared field never reaches the
  // structured data and an Organization with nothing to say isn't rendered.
  // next-seo only maps `id` and `type` to `@id` and `@type` at the top
  // level, so the nested image uses the JSON-LD keys directly.
  const organizationImage = pickJsonLdValues({
    '@id': organization?.image?.id,
    url: organization?.image?.url,
    caption: organization?.image?.caption,
  })
  const organizationJsonLd = pickJsonLdValues({
    // Trimmed like the `publisher` fallback above, so both carry the same ID.
    id: organization?.id?.trim(),
    url: organization?.url,
    sameAs: organization?.sameAs?.filter(hasJsonLdValue),
    logo: organization?.logo,
    name: organization?.name,
    legalName: organization?.legalName,
    email: organization?.email,
    telephone: organization?.telephone,
    image: hasJsonLdValue(organizationImage)
      ? { '@type': 'ImageObject', ...organizationImage }
      : undefined,
    address: pickJsonLdValues({ ...organization?.address }),
  })

  const storeUrl = getStoreURL(router.locale)

  // `||` so empty CMS fields fall back to the store defaults.
  const title = settings?.seo?.title || storeConfig.seo.title
  const description = settings?.seo?.description || storeConfig.seo.description
  const canonical = settings?.seo?.canonical || storeUrl

  // Google uses the WebSite structured data to pick the site name shown in
  // search results. The sitelinks search box (`potentialAction`) is not
  // emitted: Google retired it. next-seo's SiteLinksSearchBoxJsonLd always
  // adds `potentialAction`, so the script is rendered directly.
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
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
        A cleared Organization is kept as an object with empty fields, which
        would otherwise render a bare `{"@type":"Organization"}` next to a
        store's own markup.
      */}
      {hasJsonLdValue(organizationJsonLd) && (
        <OrganizationJsonLd
          type="Organization"
          // next-seo types `name` and `url` as required, but every
          // Organization property is optional in schema.org and the CMS.
          {...(organizationJsonLd as ComponentProps<typeof OrganizationJsonLd>)}
        />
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
          contentType="home"
          globalSections={globalSections}
          sections={sections}
          settings={settings}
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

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

  const publisherId = settings?.seo?.publisherId || storeConfig.seo.publisherId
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
        Only emit Organization when the CMS has a value for it. A cleared
        Organization is kept as an empty object, which would otherwise render
        a bare `{"@type":"Organization"}` next to a store's own markup.
      */}
      {hasJsonLdValue(settings?.seo?.organization) && (
        <OrganizationJsonLd
          type="Organization"
          {...(settings?.seo?.organization?.id && {
            id: settings.seo.organization.id,
          })}
          {...(settings?.seo?.organization?.url && {
            url: settings.seo.organization.url,
          })}
          {...(settings?.seo?.organization?.sameAs?.length && {
            sameAs: settings.seo.organization.sameAs,
          })}
          {...(settings?.seo?.organization?.logo && {
            logo: settings.seo.organization.logo,
          })}
          {...(settings?.seo?.organization?.name && {
            name: settings.seo.organization.name,
          })}
          {...(settings?.seo?.organization?.legalName && {
            legalName: settings.seo.organization.legalName,
          })}
          {...(settings?.seo?.organization?.email && {
            email: settings.seo.organization.email,
          })}
          {...(settings?.seo?.organization?.telephone && {
            telephone: settings.seo.organization.telephone,
          })}
          {...(hasJsonLdValue(settings?.seo?.organization?.image) && {
            image: {
              type: 'ImageObject',
              ...(settings?.seo?.organization?.image?.url && {
                url: settings.seo.organization.image.url,
              }),
              ...(settings?.seo?.organization?.image?.caption && {
                caption: settings.seo.organization.image.caption,
              }),
              ...(settings?.seo?.organization?.image?.id && {
                id: settings.seo.organization.image.id,
              }),
            },
          })}
          {...(Object.keys(organizationAddress).length !== 0 && {
            address: organizationAddress,
          })}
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

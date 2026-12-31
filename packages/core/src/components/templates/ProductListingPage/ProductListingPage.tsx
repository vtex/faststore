import type { SearchState } from '@faststore/sdk'
import {
  formatSearchState,
  parseSearchState,
  SearchProvider,
} from '@faststore/sdk'
import { BreadcrumbJsonLd, NextSeo } from 'next-seo'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useRef } from 'react'

import type {
  ServerCollectionPageQueryQuery,
  ServerManyProductsQueryQuery,
  ServerManyProductsQueryQueryVariables,
} from '@generated/graphql'
import { ITEMS_PER_PAGE } from 'src/constants'
import { useApplySearchState } from 'src/sdk/search/state'

import type { PLPContentType } from 'src/server/cms/plp'

import storeConfig from '../../../../discovery.config'
import { faststoreLoader } from 'src/components/ui/Image/loader'
import { LocalizedProductProvider } from 'src/sdk/localization/LocalizedProductContext'
import ProductListing from './ProductListing'
import { getStoreURL } from 'src/sdk/localization/useLocalizationConfig'
import { buildHreflangLinks } from 'src/utils/localization/hreflang'

export type ProductListingPageProps = {
  data: ServerCollectionPageQueryQuery & ServerManyProductsQueryQuery
  serverManyProductsVariables: ServerManyProductsQueryQueryVariables
  page: PLPContentType
  globalSections?: Array<{ name: string; data: any }>
  globalSettings?: Record<string, unknown>
}

type UseSearchParams = {
  collection: ServerCollectionPageQueryQuery['collection']
  sort: SearchState['sort']
  serverData?: ServerCollectionPageQueryQuery & ServerManyProductsQueryQuery
}
export const useSearchParams = ({
  collection,
  sort,
  serverData,
}: UseSearchParams): SearchState => {
  const selectedFacets = [
    ...collection?.meta.selectedFacets,
    {
      key: 'fuzzy',
      value: serverData?.search?.metadata?.fuzzy ?? 'auto',
    },
    {
      key: 'operator',
      value: serverData?.search?.metadata?.logicalOperator ?? 'and',
    },
  ]
  const { asPath: routerAsPath, isReady } = useRouter()
  // A static PLP is rendered without the query string, but in the browser
  // `asPath` already has it before the router is ready. Ignore it until then,
  // so hydration renders the same search state as the server HTML; the query
  // is applied on the next render, once Next marks the router ready.
  const [pathname] = routerAsPath.split('?')
  const asPath = isReady ? routerAsPath : pathname

  const hrefState = useMemo(() => {
    const url = new URL(asPath, 'http://localhost')

    const shouldUpdateDefaultSort = sort && !url.searchParams.has('sort')
    if (shouldUpdateDefaultSort) {
      url.searchParams.set('sort', sort)
    }

    const newState = parseSearchState(url)
    // In case we are in an incomplete url
    if (newState.selectedFacets.length === 0) {
      newState.selectedFacets = selectedFacets
    }

    return formatSearchState(newState).href
  }, [asPath, selectedFacets, sort])

  return useMemo(() => parseSearchState(new URL(hrefState)), [hrefState])
}

export default function ProductListingPage({
  page: plpContentType,
  data: server,
  serverManyProductsVariables,
  globalSections,
  globalSettings,
}: ProductListingPageProps) {
  const { settings } = plpContentType
  const collection = server.collection
  const router = useRouter()
  const applySearchState = useApplySearchState()
  // Opening a PLP must not write to the URL: Next resets a static page's URL
  // to the one the shopper opened once the router is ready, and the search
  // state catches up with the query string in that same render. Changes are
  // written only after that, so the URL changes only when the shopper does.
  const searchStateMatchesUrl = useRef(false)
  useEffect(() => {
    if (router.isReady) {
      searchStateMatchesUrl.current = true
    }
  }, [router.isReady])
  const handleSearchStateChange = useCallback(
    (url: URL) => {
      if (searchStateMatchesUrl.current) {
        applySearchState(url)
      }
    },
    [applySearchState]
  )
  const searchParams = useSearchParams({
    collection,
    sort: settings?.productGallery?.sortBySelection as SearchState['sort'],
    serverData: server,
  })

  const {
    seo: { plp: plpSeo, ...storeSeo },
  } = storeConfig
  const title = collection?.seo.title || storeSeo.title
  const titleTemplate =
    settings?.seo?.titleTemplate ??
    plpSeo?.titleTemplate ??
    storeSeo.titleTemplate
  const description =
    collection?.seo.description || // Use description that comes from the Checkout API
    plpSeo?.descriptionTemplate?.replace(/%s/g, () => title) || // Use description template from the SEO config for PLP
    storeSeo.description // Use default description from the store SEO config
  const otherLocales = server.collection?.otherLocales
  const storeURL = getStoreURL(router.locale).replace(/\/$/, '')

  // The slug the catalog resolves, not the one the shopper typed: by-linkid
  // matches case-insensitively, so /Apparel and /apparel are the same page and
  // must not each claim to be canonical. `otherLocales` is deliberately not
  // used here — it only carries registered translations, so a page reached
  // through a locale with no translation of its own would have no canonical at
  // all. Falls back to the visited path when the backend resolves no slug.
  const canonicalSlug = server.collection?.canonicalSlug
  const [pathname] = router.asPath.split('?')
  const canonical = canonicalSlug
    ? `${storeURL}/${canonicalSlug}`
    : `${storeURL}${pathname}`

  const hreflangLinks = buildHreflangLinks(otherLocales, router.locale)
  const itemsPerPage = settings?.productGallery?.itemsPerPage ?? ITEMS_PER_PAGE

  let itemListElements = collection?.breadcrumbList.itemListElement ?? []
  if (itemListElements.length !== 0) {
    itemListElements = itemListElements.map(
      ({ item: pathname, name, position }) => {
        const pageUrl = storeURL + pathname

        return { name, position, item: pageUrl }
      }
    )
  }

  // Preload the first product image so the browser fetches it at parse time,
  // before JS hydration. PSI consistently identifies the first product grid
  // item as the LCP element even when a Hero section is present — the hero
  // renders at a smaller visual area than the first product card on mobile.
  //
  // Width reasoning: next.config.js imageSizes=[34,68,154,320], deviceSizes=[360,412,...].
  // Product cards use sizes="30vw". At Lighthouse mobile (412px viewport, DPR≈2):
  //   30vw × 412 × 2 = 247px → browser picks 320 (first step ≥ 247 in the srcset).
  // Using 320 here makes the preload URL exactly match the <img> srcset selection,
  // so the browser can reuse the preloaded response instead of fetching a second URL.
  const rawLcpImageUrl: string | undefined =
    server?.search?.products?.edges?.[0]?.node?.image?.[0]?.url
  const lcpImageUrl = rawLcpImageUrl
    ? faststoreLoader({
        src: rawLcpImageUrl,
        width: 320,
        quality: 75,
      })
    : undefined

  return (
    <LocalizedProductProvider otherLocales={otherLocales} urlSuffix="">
      <SearchProvider
        onChange={handleSearchStateChange}
        itemsPerPage={itemsPerPage}
        // Until the router is ready the search state ignores the query string,
        // so the gallery would start at page 0 instead of the `?page=` one.
        shouldResetInfiniteScroll={
          router.isReady && !storeConfig.experimental?.scrollRestoration
        }
        {...searchParams}
      >
        {lcpImageUrl && (
          <Head>
            <link
              rel="preload"
              as="image"
              href={lcpImageUrl}
              fetchPriority="high"
            />
          </Head>
        )}
        {/* SEO */}
        <NextSeo
          title={title}
          description={description}
          titleTemplate={titleTemplate}
          canonical={canonical}
          languageAlternates={hreflangLinks}
          openGraph={{
            type: 'website',
            title,
            description,
          }}
        />
        <BreadcrumbJsonLd itemListElements={itemListElements} />

        <ProductListing
          globalSections={globalSections}
          globalSettings={globalSettings}
          page={plpContentType}
          data={server}
          serverManyProductsVariables={serverManyProductsVariables}
        />
      </SearchProvider>
    </LocalizedProductProvider>
  )
}

import type { ContentData, Locator } from '@vtex/client-cms'
import type ClientCMS from '@vtex/client-cms'

import MultipleContentError from 'src/sdk/error/MultipleContentError'
import { getStoreURL } from 'src/sdk/localization/useLocalizationConfig'
import { createPromiseCache } from 'src/server/content/promiseCache'
import { sanitizeHost } from 'src/utils/utilities'
import config from '../../../discovery.config'
import { ResilientClientCMS } from './ResilientClientCMS'

export type Options =
  | Locator
  | {
      contentType: string
      filters?: Record<string, string>
    }

type ProductGallerySettings = {
  productGallery: {
    itemsPerPage: number
    sortBySelection: string
  }
}

export type SearchSettings = {
  settings: {
    seo: {
      titleTemplate?: string
    }
  } & ProductGallerySettings
}

export type SearchContentType = ContentData & SearchSettings

export type PageContentType = ContentData & {
  settings: {
    seo: {
      slug: string
      title: string
      titleTemplate?: string
      description: string
      canonical?: string
      name?: string
      publisherId?: string
      organization?: {
        id?: string
        url?: string
        sameAs?: string[]
        logo?: string
        image?: {
          url?: string
          caption?: string
          id?: string
        }
        name?: string
        legalName?: string
        email?: string
        telephone?: string
        address?: {
          streetAddress?: string
          addressLocality?: string
          postalCode?: string
          addressCountry?: string
        }
      }
    }
  }
}

export const isLocator = (x: any): x is Locator =>
  typeof x.contentType === 'string' &&
  (typeof x.releaseId === 'string' ||
    typeof x.documentId === 'string' ||
    typeof x.versionId === 'string')

export const clientCMS = new ResilientClientCMS({
  workspace: config.api.workspace,
  tenant: config.api.storeId,
  builder:
    (config.contentSource as Record<string, string>)?.project ?? 'faststore',
  host: sanitizeHost(new URL(getStoreURL()).origin),
})

type CMSPageResult = { data: ContentData[] }

export const cmsPageCache = createPromiseCache<CMSPageResult>()

type GetCMSPageOptions = {
  /**
   * Reuse a document fetched by locator. Only safe when the locator does not
   * come from a preview, since preview versions change between requests.
   */
  cache?: boolean
}

/**
 * Listings by content type never carry preview data (previews always resolve
 * to a locator), so they are shared across pages. Filtered listings depend on
 * the page (e.g. landing page slug) and stay uncached.
 */
export const getCMSPage = async (
  options: Options,
  cmsClient: ClientCMS = clientCMS,
  { cache = false }: GetCMSPageOptions = {}
): Promise<CMSPageResult> => {
  const shareable = cmsClient === clientCMS

  if (isLocator(options)) {
    const fetchByLocator = () =>
      cmsClient.getCMSPage(options).then((page) => ({ data: [page] }))

    if (!cache || !shareable) {
      return fetchByLocator()
    }

    const { contentType, documentId, versionId, releaseId } = options
    return cmsPageCache.get(
      JSON.stringify([
        'locator',
        contentType,
        documentId,
        versionId,
        releaseId,
      ]),
      fetchByLocator
    )
  }

  if (options.filters || !shareable) {
    return listCMSPages(options, cmsClient)
  }

  return cmsPageCache.get(JSON.stringify(['list', options.contentType]), () =>
    listCMSPages(options, cmsClient)
  )
}

const listCMSPages = async (
  options: Exclude<Options, Locator>,
  cmsClient: ClientCMS
): Promise<CMSPageResult> => {
  const pages = []
  const page = 1
  const perPage = 10
  const response = await cmsClient.getCMSPagesByContentType(
    options.contentType,
    { filters: options.filters, page: page, perPage }
  )

  pages.push(...response.data)

  const totalPagesToFetch = Math.ceil(response.totalItems / perPage) // How many pages have content
  const pagesToFetch = Array.from(
    { length: totalPagesToFetch - 1 }, // We want all those pages minus the first one that we fetched
    (_, i) => i + 2 // + 1 because indices are 0 based, and + 1 because we already fetched the first
  )

  if (response.totalItems > pages.length) {
    const restOfPages = await Promise.all(
      pagesToFetch.map((i) =>
        cmsClient.getCMSPagesByContentType(options.contentType, {
          filters: options.filters,
          page: i,
          perPage,
        })
      )
    )

    restOfPages.forEach((response) => {
      pages.push(...response.data)
    })
  }

  return { data: pages }
}

export const getPage = async <T extends ContentData>(
  options: Options,
  getOptions?: GetCMSPageOptions
) => {
  const result = await getCMSPage(options, clientCMS, getOptions)

  const pages = result.data

  if (pages.length > 1) {
    throw new MultipleContentError(options)
  }

  return pages[0] as T
}

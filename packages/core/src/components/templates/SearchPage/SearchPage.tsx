import type { ClientProductGalleryQueryQuery as ClientProductGalleryQuery } from '@generated/graphql'
import { useMemo } from 'react'
import RenderSections from 'src/components/cms/RenderSections'
import COMPONENTS from 'src/components/cms/search/Components'
import type { SearchPageContextType } from 'src/pages/s'
import PageProvider, {
  type SearchPageContext,
} from 'src/sdk/overrides/PageProvider'
import {
  useCreateUseGalleryPage,
  UseGalleryPageContext,
} from 'src/sdk/product/usePageProductsQuery'
import type { SearchContentType } from 'src/server/cms'

export type SearchPageProps = {
  data: SearchPageContextType & ClientProductGalleryQuery
  page: SearchContentType
  globalSections?: Array<{ name: string; data: any }>
  globalSettings?: Record<string, unknown>
}

function SearchPage({
  page: { sections, settings },
  data: serverData,
  globalSections,
  globalSettings,
}: Readonly<SearchPageProps>) {
  const { pages, useGalleryPage } = useCreateUseGalleryPage()

  // A new context object on every render updates every page context consumer,
  // and an update that reaches a Suspense boundary still hydrating throws
  // React error #421.
  const context = useMemo(
    () =>
      ({
        data: {
          ...serverData,
          pages,
        },
        globalSettings,
      }) as SearchPageContext,
    [serverData, pages, globalSettings]
  )

  return (
    <>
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
        <UseGalleryPageContext.Provider value={useGalleryPage}>
          <RenderSections
            contentType="search"
            sections={sections}
            settings={settings}
            globalSections={globalSections}
            components={COMPONENTS}
          />
        </UseGalleryPageContext.Provider>
      </PageProvider>
    </>
  )
}

export default SearchPage

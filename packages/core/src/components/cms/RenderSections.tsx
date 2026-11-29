import {
  type ComponentType,
  type PropsWithChildren,
  type ReactNode,
  memo,
  useEffect,
  useMemo,
  useRef,
} from 'react'

import { useUI } from '@faststore/ui'
import type { Section } from '@vtex/client-cms'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import PageSectionsRenderer from 'src/customizations/src/components/PageSectionsRenderer'
import useTTI from 'src/sdk/performance/useTTI'
import { isContentPlatformSource } from 'src/server/content/utils'
import COMPONENTS from './global/Components'
import SectionBoundary from './SectionBoundary'
import ViewportObserver from './ViewportObserver'

interface Props {
  components?: Record<string, ComponentType<any>>
  contentType?: string
  globalSections?: Array<{ name: string; data: any }> | null
  sections?: Array<{
    name: string
    data: any
    $componentKey?: string
  }> | null
  isInteractive?: boolean
  settings?: Record<string, unknown>
}

type RenderSectionsBaseProps = Props & {
  /**
   * Opts the whole render pass out of viewport lazy loading, so every section
   * renders on first paint (SSR HTML included) instead of behind a placeholder.
   *
   * Meant for authenticated, above-the-fold pages such as My Account, where
   * lazy loading only delays content. The public storefront must not set it.
   *
   * Wider counterpart of the per-section `data.skipLazyLoadingSection` flag.
   *
   * Only `RenderSectionsBase` honours it: the default `RenderSections` export
   * also renders global sections (CartSidebar, RegionModal, RegionSlider),
   * whose lazy loading is load-bearing, so it must not be opted out wholesale.
   */
  skipLazyLoading?: boolean
}

const REGION_SLIDER_SECTION_NAME = 'RegionSlider'

const SECTIONS_OUT_OF_VIEWPORT = [
  'CartSidebar',
  'RegionModal',
  REGION_SLIDER_SECTION_NAME,
]

/** Filter CMS metadata props so they are not passed to section components (and thus to the DOM). */
function getSectionProps(data: Record<string, unknown>) {
  const { $componentKey: _key, $componentTitle: _title, ...sectionProps } = data
  return sectionProps
}

/**
 * Ensure a RegionSlider section exists in the iteration. After PR #2961 the
 * section was removed from `sections.json`, so CP-based stores (whose CP
 * schemas were generated in PR #3071) and fresh hCMS stores no longer have it
 * in their CMS content. The runtime still expects the section to flow through
 * `RenderSections` so that `LazyLoadingSection` can gate the lazy import on
 * `regionSlider.isOpen`. Inject the entry only if it is not already present in
 * `sections` or `globalSections` to avoid double-rendering for legacy hCMS
 * stores that have it persisted in their CMS.
 */
function withRegionSliderSection(
  sections: Section[] | null | undefined,
  globalSections: Section[] | null | undefined
): Section[] {
  const base = sections ?? []
  const isPresent =
    base.some(({ name }) => name === REGION_SLIDER_SECTION_NAME) ||
    globalSections?.some(({ name }) => name === REGION_SLIDER_SECTION_NAME)

  if (isPresent) return base

  return [...base, { name: REGION_SLIDER_SECTION_NAME, data: {} }]
}

const Toast = dynamic(
  () => import(/* webpackChunkName: "Toast" */ '../common/Toast'),
  { ssr: false }
)

const PreviewTag = dynamic(
  () => import(/* webpackChunkName: "PreviewTag" */ '../common/PreviewTag'),
  { ssr: false }
)

const EMPTY_SECTIONS: Section[] = []

export const EMPTY_SECTIONS_WARNING =
  '[faststore:empty-page-props] RenderSections received neither globalSections nor sections. The page props are empty, which usually means a cached or skipped Next.js data response.'

const useDividedSections = (sections: Section[] | null | undefined) => {
  return useMemo(() => {
    const resolvedSections = sections ?? EMPTY_SECTIONS
    const indexChildren = resolvedSections.findIndex(
      ({ name }) => name === 'Children'
    )
    const hasChildren = indexChildren > -1

    return {
      hasChildren,
      firstSections: hasChildren
        ? resolvedSections.slice(0, indexChildren)
        : resolvedSections,
      ...(hasChildren && {
        lastSections: resolvedSections.slice(indexChildren + 1),
      }),
    }
  }, [sections])
}

/**
 * This component is responsible for lazy loading Sections that are out of the viewport.
 * It achieves this by:
 * 1. Using the IntersectionObserver API for Sections below the fold.
 * 2. Checking the UI context for Sections that are not in the viewport, such as the CartSidebar and RegionModal.
 *
 * @param sectionName
 */
export const LazyLoadingSection = ({
  sectionName,
  children,
  debug = false,
  isInteractive = false,
}: {
  sectionName: string
  children: ReactNode
  debug?: boolean
  isInteractive?: boolean
}) => {
  const { cart: displayCart, modal: displayModal, regionSlider } = useUI()

  if (SECTIONS_OUT_OF_VIEWPORT.includes(sectionName)) {
    const shouldLoad =
      isInteractive ||
      (sectionName === 'CartSidebar' && displayCart) ||
      (sectionName === 'RegionModal' && displayModal) ||
      (sectionName === 'RegionSlider' &&
        regionSlider.isOpen &&
        regionSlider.type !== 'none')

    if (debug) {
      console.log(
        `section SECTIONS_OUT_OF_VIEWPORT '${sectionName}' shouldLoad:`,
        shouldLoad
      )
    }

    return shouldLoad ? <>{children}</> : null
  }

  return (
    <ViewportObserver
      sectionName={sectionName}
      debug={debug}
      isInteractive={isInteractive}
    >
      {children}
    </ViewportObserver>
  )
}

export const RenderSectionsBase = ({
  sections = [],
  components,
  isInteractive,
  skipLazyLoading,
}: RenderSectionsBaseProps) => {
  return (
    <>
      {sections.map(({ name, data = {}, $componentKey }, index) => {
        const key = $componentKey ?? name
        const Component = components[key]

        if (!Component) {
          // TODO: add a documentation link to help to do this
          console.warn(
            `${key} not found. Add a new component for this section or remove it from the CMS`
          )

          return null
        }

        const sectionProps = getSectionProps(data)

        return (
          <SectionBoundary key={`cms-section-${name}-${index}`} name={name}>
            {skipLazyLoading || data.skipLazyLoadingSection ? (
              <Component {...sectionProps} />
            ) : (
              <LazyLoadingSection
                sectionName={name}
                isInteractive={isInteractive}
              >
                <Component {...sectionProps} />
              </LazyLoadingSection>
            )}
          </SectionBoundary>
        )
      })}
    </>
  )
}

function RenderSections({
  children,
  contentType,
  globalSections,
  sections,
  settings,
  components = COMPONENTS,
}: PropsWithChildren<Props>) {
  const { firstSections, lastSections } = useDividedSections(
    globalSections ?? sections
  )

  const augmentedSections = useMemo(
    () => withRegionSliderSection(sections, globalSections),
    [sections, globalSections]
  )
  const renderedPageSections = useRef<Section[]>([])
  renderedPageSections.current = []

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !contentType) return

    const expectedNames = augmentedSections
      .map(({ name }) => name)
      .sort((left, right) => left.localeCompare(right))
    const renderedNames = renderedPageSections.current
      .map(({ name }) => name)
      .sort((left, right) => left.localeCompare(right))
    const renderedEverySection =
      expectedNames.length === renderedNames.length &&
      expectedNames.every((name, index) => name === renderedNames[index])

    if (!renderedEverySection) {
      console.warn(
        `PageSectionsRenderer for "${contentType}" must render every section exactly once. Expected: ${expectedNames.join(', ')}. Rendered: ${renderedNames.join(', ')}.`
      )
    }
  }, [augmentedSections, contentType, settings])

  const hasNoSections = globalSections == null && sections == null

  useEffect(() => {
    if (hasNoSections) {
      console.warn(EMPTY_SECTIONS_WARNING)
    }
  }, [hasNoSections])

  const { isInteractive } = useTTI()
  const router = useRouter()

  const shouldDisplayPreviewTag = isContentPlatformSource() && router.isPreview

  return (
    <>
      {shouldDisplayPreviewTag && (
        <LazyLoadingSection
          sectionName="PreviewTag"
          isInteractive={isInteractive}
        >
          <PreviewTag />
        </LazyLoadingSection>
      )}
      {firstSections && (
        <RenderSectionsBase
          sections={firstSections}
          components={components}
          isInteractive={isInteractive}
        />
      )}
      {augmentedSections.length > 0 &&
        (contentType ? (
          <PageSectionsRenderer
            contentType={contentType}
            sections={augmentedSections}
            settings={settings}
            renderSections={(pageSections) => {
              renderedPageSections.current.push(...pageSections)

              return (
                <RenderSectionsBase
                  sections={pageSections}
                  components={components}
                  isInteractive={isInteractive}
                />
              )
            }}
          />
        ) : (
          <RenderSectionsBase
            sections={augmentedSections}
            components={components}
            isInteractive={isInteractive}
          />
        ))}
      {children}
      <LazyLoadingSection sectionName="Toast" isInteractive={isInteractive}>
        <Toast />
      </LazyLoadingSection>

      {lastSections && (
        <RenderSectionsBase
          sections={lastSections}
          components={components}
          isInteractive={isInteractive}
        />
      )}
    </>
  )
}

export default memo(RenderSections)

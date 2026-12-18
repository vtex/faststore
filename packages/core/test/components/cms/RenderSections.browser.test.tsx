import { UIProvider } from '@faststore/ui'
import { render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import type { PageSectionsRendererProps } from 'src/components/cms/PageSectionsRenderer'
import RenderSections, {
  RenderSectionsBase,
} from 'src/components/cms/RenderSections'
import { getDefaultMyAccountSections } from 'src/server/cms/myAccountDefaultSections'

const router = vi.hoisted(() => ({ asPath: '/', isPreview: false }))

vi.mock('next/dynamic', () => ({ default: () => () => null }))
vi.mock('next/router', () => ({
  useRouter: () => router,
}))
vi.mock('src/sdk/performance/useTTI', () => ({
  default: () => ({ isInteractive: true }),
}))
vi.mock('src/server/content/utils', () => ({
  isContentPlatformSource: () => false,
}))
vi.mock('src/components/cms/global/Components', () => ({ default: {} }))
vi.mock('src/customizations/src/components/PageSectionsRenderer', () => ({
  default: ({
    contentType,
    sections,
    settings,
    renderSections,
  }: Readonly<PageSectionsRendererProps>) => {
    if (settings?.throwOnRender) {
      throw new Error('custom page renderer failed')
    }

    const pageSections = settings?.omitLastSection
      ? sections.slice(0, -1)
      : sections
    const renderedSections = settings?.splitSections ? (
      <>
        {renderSections(pageSections.slice(0, 1))}
        {renderSections(pageSections.slice(1))}
      </>
    ) : (
      renderSections(
        settings?.duplicateFirst ? [sections[0], sections[0]] : pageSections
      )
    )

    return (
      <div
        data-testid="page-sections-renderer"
        data-content-type={contentType}
        data-layout={String(settings?.layout)}
      >
        {renderedSections}
      </div>
    )
  },
}))

/**
 * First-paint behavior of the My Account pages.
 *
 * Sections rendered through `RenderSectionsBase` go through `ViewportObserver`,
 * which emits an 823px-tall placeholder instead of the section content until the
 * element intersects the viewport. That is correct for the public storefront and
 * wrong for My Account, which is authenticated, SSR and above the fold.
 *
 * `skipLazyLoading` opts a whole render pass out of it.
 */

/** Never-firing observer — reproduces the pre-intersection (first paint) state. */
class NeverIntersectingObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds = [] as unknown as ReadonlyArray<number>
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

beforeAll(() => {
  window.IntersectionObserver =
    NeverIntersectingObserver as unknown as typeof IntersectionObserver
})

const orderDetailsSections = getDefaultMyAccountSections(
  'myAccountOrderDetails'
).filter((section) => section.$componentKey !== 'AccountNavigation')

const markerComponents = Object.fromEntries(
  orderDetailsSections.map((section) => [
    section.$componentKey,
    () => <div>{section.$componentKey}</div>,
  ])
)

describe('skipLazyLoading', () => {
  it('renders section content immediately instead of a placeholder', () => {
    const { container } = render(
      <UIProvider>
        <RenderSectionsBase
          skipLazyLoading
          sections={[{ name: 'AccountOrderStatus', data: {} }]}
          components={{ AccountOrderStatus: () => <div>status</div> }}
        />
      </UIProvider>
    )

    expect(screen.getByText('status')).toBeTruthy()
    expect(container.querySelector('[data-store-section-name]')).toBeNull()
  })

  it('renders every default order-details section on first paint', () => {
    const { container } = render(
      <UIProvider>
        <RenderSectionsBase
          skipLazyLoading
          sections={orderDetailsSections}
          components={markerComponents}
        />
      </UIProvider>
    )

    for (const section of orderDetailsSections) {
      expect(screen.getByText(section.$componentKey)).toBeTruthy()
    }

    expect(
      container.querySelectorAll('[data-store-section-name]')
    ).toHaveLength(0)
  })

  it('covers store-authored sections, not only the framework defaults', () => {
    render(
      <UIProvider>
        <RenderSectionsBase
          skipLazyLoading
          sections={[{ name: 'StoreCustomAccountSection', data: {} }]}
          components={{
            StoreCustomAccountSection: () => <div>custom</div>,
          }}
        />
      </UIProvider>
    )

    expect(screen.getByText('custom')).toBeTruthy()
  })

  it('puts the section content in the SSR HTML, not the placeholder', () => {
    const html = renderToString(
      <UIProvider>
        <RenderSectionsBase
          skipLazyLoading
          sections={orderDetailsSections}
          components={markerComponents}
        />
      </UIProvider>
    )

    expect(html).toContain('AccountOrderStatus')
    expect(html).not.toContain('data-store-section-name')
    expect(html).not.toContain('823')
  })

  it('preserves lazy loading when the flag is absent', () => {
    const { container } = render(
      <UIProvider>
        <RenderSectionsBase
          sections={[{ name: 'AccountOrderStatus', data: {} }]}
          components={{ AccountOrderStatus: () => <div>status</div> }}
        />
      </UIProvider>
    )

    expect(screen.queryByText('status')).toBeNull()

    const placeholder = container.querySelector(
      '[data-store-section-name="AccountOrderStatus"]'
    ) as HTMLElement | null

    expect(placeholder?.style.height).toBe('823px')
  })
})

describe('PageSectionsRenderer customization', () => {
  it('receives generic page context and renders the injected slider outside the custom layout', () => {
    render(
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={[]}
          sections={[{ name: 'Primary', data: {} }]}
          settings={{ layout: 'sidebar' }}
          components={{
            Primary: () => <div>primary</div>,
            RegionSlider: () => <div>region slider</div>,
          }}
        />
      </UIProvider>
    )

    const renderer = screen.getByTestId('page-sections-renderer')

    expect(renderer.getAttribute('data-content-type')).toBe('customPage')
    expect(renderer.getAttribute('data-layout')).toBe('sidebar')
    expect(renderer.contains(screen.getByText('primary'))).toBe(true)
    expect(renderer.contains(screen.getByText('region slider'))).toBe(false)
  })

  it('renders a persisted global slider exactly once', () => {
    render(
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={[{ name: 'RegionSlider', data: {} }]}
          sections={[{ name: 'Primary', data: {} }]}
          components={{
            Primary: () => <div>primary</div>,
            RegionSlider: () => <div>region slider</div>,
          }}
        />
      </UIProvider>
    )

    expect(screen.getAllByText('region slider')).toHaveLength(1)
  })

  it.each(['404', '500'])(
    'renders the %s page on the server without calling the override',
    (contentType) => {
      const html = renderToString(
        <UIProvider>
          <RenderSections
            contentType={contentType}
            globalSections={[]}
            sections={[
              { name: 'ErrorBody', data: { skipLazyLoadingSection: true } },
            ]}
            settings={{ throwOnRender: true }}
            components={{
              ErrorBody: () => <div>error page body</div>,
              RegionSlider: () => null,
            }}
          />
        </UIProvider>
      )

      expect(html).toContain('error page body')
      expect(html).not.toContain('page-sections-renderer')
    }
  )

  it('falls back to the default layout on the client and retries on navigation', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const page = (throwOnRender: boolean) => (
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={[]}
          sections={[{ name: 'Primary', data: {} }]}
          settings={{ throwOnRender }}
          components={{
            Primary: () => <div>primary</div>,
            RegionSlider: () => <div>region slider</div>,
          }}
        />
      </UIProvider>
    )

    try {
      const { rerender } = render(page(true))

      expect(screen.queryByTestId('page-sections-renderer')).toBeNull()
      expect(screen.getByText('primary')).toBeTruthy()
      expect(screen.getAllByText('region slider')).toHaveLength(1)
      expect(consoleError).toHaveBeenCalledWith(
        expect.stringContaining('custom page renderer failed')
      )

      router.asPath = '/?sort=price'
      rerender(page(false))

      expect(screen.queryByTestId('page-sections-renderer')).toBeNull()
      expect(screen.getByText('primary')).toBeTruthy()

      router.asPath = '/next'
      rerender(page(false))

      expect(
        screen
          .getByTestId('page-sections-renderer')
          .contains(screen.getByText('primary'))
      ).toBe(true)
    } finally {
      router.asPath = '/'
      consoleError.mockRestore()
    }
  })

  it('keeps healthy sections mounted when search query and hash change', () => {
    const components = {
      Primary: () => <div>primary</div>,
      RegionSlider: () => null,
    }
    const page = () => (
      <UIProvider>
        <RenderSections
          contentType="search"
          globalSections={[]}
          sections={[{ name: 'Primary', data: {} }]}
          components={components}
        />
      </UIProvider>
    )

    try {
      router.asPath = '/search?q=fridge'
      const { rerender } = render(page())
      const section = screen.getByText('primary')

      router.asPath = '/search?q=fridge&sort=price#results'
      rerender(page())

      expect(screen.getByText('primary')).toBe(section)
    } finally {
      router.asPath = '/'
    }
  })

  it('warns when a renderer repeats one section and drops another with the same name', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      render(
        <UIProvider>
          <RenderSections
            contentType="customPage"
            globalSections={[]}
            sections={[
              { name: 'Shelf', data: { label: 'first shelf' } },
              { name: 'Shelf', data: { label: 'second shelf' } },
            ]}
            settings={{ duplicateFirst: true }}
            components={{
              Shelf: ({ label }) => <div>{label}</div>,
              RegionSlider: () => null,
            }}
          />
        </UIProvider>
      )

      expect(screen.getAllByText('first shelf')).toHaveLength(2)
      expect(screen.queryByText('second shelf')).toBeNull()
      expect(consoleWarn).toHaveBeenCalledWith(
        expect.stringContaining('must render every section exactly once')
      )
    } finally {
      consoleWarn.mockRestore()
    }
  })

  it('allows a custom renderer to group every section across multiple calls', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    render(
      <StrictMode>
        <UIProvider>
          <RenderSections
            contentType="customPage"
            globalSections={[]}
            sections={[
              { name: 'Primary', data: {} },
              { name: 'Secondary', data: {} },
            ]}
            settings={{ splitSections: true }}
            components={{
              Primary: () => <div>primary</div>,
              Secondary: () => <div>secondary</div>,
              RegionSlider: () => <div>region slider</div>,
            }}
          />
        </UIProvider>
      </StrictMode>
    )

    expect(screen.getAllByText('primary')).toHaveLength(1)
    expect(screen.getAllByText('secondary')).toHaveLength(1)
    expect(consoleWarn).not.toHaveBeenCalled()
    consoleWarn.mockRestore()
  })

  it('resets delegated section tracking between renders', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const page = (layout: string) => (
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={[]}
          sections={[{ name: 'Primary', data: {} }]}
          settings={{ layout }}
          components={{
            Primary: () => <div>primary</div>,
            RegionSlider: () => <div>region slider</div>,
          }}
        />
      </UIProvider>
    )
    const { rerender } = render(page('first'))

    rerender(page('second'))

    expect(consoleWarn).not.toHaveBeenCalled()
    consoleWarn.mockRestore()
  })

  it('revalidates delegation when settings change', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sections = [{ name: 'Primary', data: {} }]
    const globalSections: [] = []
    const components = {
      Primary: () => <div>primary</div>,
      RegionSlider: () => <div>region slider</div>,
    }
    const page = (omitLastSection: boolean) => (
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={globalSections}
          sections={sections}
          settings={{ omitLastSection }}
          components={components}
        />
      </UIProvider>
    )
    const { rerender } = render(page(false))

    expect(consoleWarn).not.toHaveBeenCalled()

    rerender(page(true))

    expect(consoleWarn).toHaveBeenCalledWith(
      'PageSectionsRenderer for "customPage" must render every section exactly once using the original section objects. Expected: Primary. Rendered: .'
    )
    consoleWarn.mockRestore()
  })

  it('warns when a custom renderer omits a section', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    render(
      <UIProvider>
        <RenderSections
          contentType="customPage"
          globalSections={[]}
          sections={[{ name: 'Primary', data: {} }]}
          settings={{ omitLastSection: true }}
          components={{
            Primary: () => <div>primary</div>,
            RegionSlider: () => null,
          }}
        />
      </UIProvider>
    )

    expect(consoleWarn).toHaveBeenCalledWith(
      'PageSectionsRenderer for "customPage" must render every section exactly once using the original section objects. Expected: Primary. Rendered: .'
    )
    consoleWarn.mockRestore()
  })
})

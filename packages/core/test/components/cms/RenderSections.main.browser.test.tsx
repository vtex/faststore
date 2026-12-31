import { UIProvider } from '@faststore/ui'
import { render, screen } from '@testing-library/react'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import storeConfig from 'discovery.config'
import type { PageSectionsRendererProps } from 'src/components/cms/PageSectionsRenderer'
import RenderSections from 'src/components/cms/RenderSections'

vi.mock('next/router', () => ({
  useRouter: () => ({ isPreview: false }),
}))

// useTTI keeps polling with setTimeout after the test ends; in CI that timer
// can fire once the DOM environment is torn down ("window is not defined").
vi.mock('src/sdk/performance/useTTI', () => ({
  default: () => ({ isInteractive: false }),
}))

vi.mock('src/customizations/src/components/PageSectionsRenderer', () => ({
  default: ({
    sections,
    renderSections,
  }: Readonly<PageSectionsRendererProps>) => (
    <div data-testid="custom-layout">{renderSections(sections)}</div>
  ),
}))

/**
 * The page content is the `main` landmark: what sits between the global
 * sections before and after `Children` (header and footer) stays outside it.
 */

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

const eager = { skipLazyLoadingSection: true }

const components = {
  Header: () => <header>header</header>,
  Footer: () => <footer>footer</footer>,
  PageSection: () => <section>page section</section>,
  RegionSlider: () => null,
}

const renderPage = (contentType?: string) =>
  render(
    <UIProvider>
      <RenderSections
        components={components}
        contentType={contentType}
        globalSections={[
          { name: 'Header', data: eager },
          { name: 'Children', data: {} },
          { name: 'Footer', data: eager },
        ]}
        sections={[{ name: 'PageSection', data: eager }]}
      >
        <p>page children</p>
      </RenderSections>
    </UIProvider>
  )

describe('RenderSections main landmark', () => {
  const experimental = storeConfig.experimental as Record<string, unknown>

  beforeEach(() => {
    experimental.mainLandmark = true
  })

  afterEach(() => {
    experimental.mainLandmark = false
  })

  it('renders no main when experimental.mainLandmark is off (default)', () => {
    experimental.mainLandmark = false
    const { container } = renderPage()

    expect(container.querySelectorAll('main')).toHaveLength(0)
    expect(container.textContent).toContain('page section')
    expect(container.textContent).toContain('page children')
  })

  it('renders exactly one main with the page sections and children', () => {
    const { container } = renderPage()

    const mains = container.querySelectorAll('main')

    expect(mains).toHaveLength(1)
    // The @faststore/ui base styles target the core landmark by this attribute.
    expect(mains[0].hasAttribute('data-fs-main')).toBe(true)
    // Skip link target: <a href="#main-content"> focuses the main.
    expect(mains[0].id).toBe('main-content')
    expect(mains[0].tabIndex).toBe(-1)
    expect(mains[0].textContent).toContain('page section')
    expect(mains[0].textContent).toContain('page children')
  })

  it('keeps the global header and footer outside the main', () => {
    const { container } = renderPage()

    const main = container.querySelector('main') as HTMLElement

    expect(main.contains(container.querySelector('header'))).toBe(false)
    expect(main.contains(container.querySelector('footer'))).toBe(false)
  })

  it('keeps the document order header, main, footer', () => {
    const { container } = renderPage()

    const header = container.querySelector('header') as HTMLElement
    const main = container.querySelector('main') as HTMLElement
    const footer = container.querySelector('footer') as HTMLElement

    expect(
      header.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it.each([true, false])(
    'preserves the custom layout with experimental.mainLandmark set to %s',
    (mainLandmark) => {
      experimental.mainLandmark = mainLandmark
      const { container } = renderPage('pdp')
      const layout = screen.getByTestId('custom-layout')
      const main = container.querySelector('main')
      const pageChildren = screen.getByText('page children')

      expect(Boolean(main)).toBe(mainLandmark)
      expect(layout.closest('main')).toBe(main)
      expect(pageChildren.closest('main')).toBe(main)
      expect(layout.contains(screen.getByText('page section'))).toBe(true)
      expect(layout.contains(pageChildren)).toBe(false)
      expect(screen.getByRole('banner').closest('main')).toBeNull()
      expect(screen.getByRole('contentinfo').closest('main')).toBeNull()
    }
  )
})

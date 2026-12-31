import { UIProvider } from '@faststore/ui'
import { render } from '@testing-library/react'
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
import RenderSections, {
  getServerRenderedSections,
} from 'src/components/cms/RenderSections'

vi.mock('next/router', () => ({
  useRouter: () => ({ isPreview: false }),
}))

// useTTI keeps polling with setTimeout after the test ends; in CI that timer
// can fire once the DOM environment is torn down ("window is not defined").
vi.mock('src/sdk/performance/useTTI', () => ({
  default: () => ({ isInteractive: false }),
}))

/**
 * `experimental.serverRenderFirstSections`: the header sections and the first
 * page section render without lazy loading (so they are in the server HTML);
 * the rest of the page keeps lazy loading.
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

const components = {
  Alert: () => <div>alert</div>,
  Navbar: () => <nav>navbar</nav>,
  CartSidebar: () => <div>cart sidebar</div>,
  Footer: () => <footer>footer</footer>,
  Hero: () => <section>hero</section>,
  ProductShelf: () => <section>shelf</section>,
  ProductGallery: () => <section>gallery</section>,
}

const globalSections = [
  { name: 'Alert', data: {} },
  { name: 'Navbar', data: {} },
  { name: 'CartSidebar', data: {} },
  { name: 'Children', data: {} },
  { name: 'Footer', data: {} },
]

const renderPage = (
  sections: Array<{ name: string; data: Record<string, unknown> }>,
  serverRenderFirstSections = true
) =>
  render(
    <UIProvider>
      <RenderSections
        components={components}
        globalSections={globalSections}
        sections={sections}
        serverRenderFirstSections={serverRenderFirstSections}
      />
    </UIProvider>
  )

describe('getServerRenderedSections', () => {
  const header = [
    { name: 'Alert', data: {} },
    { name: 'Navbar', data: {} },
    { name: 'CartSidebar', data: {} },
  ]

  it('takes the header sections and the first page section', () => {
    const page = [
      { name: 'RegionSlider', data: {} },
      { name: 'Hero', data: {} },
      { name: 'ProductShelf', data: {} },
    ]
    const eager = getServerRenderedSections(header, page)

    expect(Array.from(eager).map(({ name }) => name)).toEqual([
      'Alert',
      'Navbar',
      'Hero',
    ])
  })

  it('keeps the product gallery lazy and does not take the next section', () => {
    const page = [
      { name: 'ProductGallery', data: {} },
      { name: 'ProductShelf', data: {} },
    ]
    const eager = getServerRenderedSections(header, page)

    expect(Array.from(eager).map(({ name }) => name)).toEqual([
      'Alert',
      'Navbar',
    ])
  })

  it('matches sections by identity, so a subset of the page keeps the choice', () => {
    const page = [
      { name: 'Hero', data: {} },
      { name: 'Hero', data: {} },
    ]
    const eager = getServerRenderedSections([], page)

    expect(eager.has(page[0])).toBe(true)
    expect(eager.has(page[1])).toBe(false)
  })
})

describe('RenderSections with experimental.serverRenderFirstSections', () => {
  const experimental = storeConfig.experimental as Record<string, unknown>

  beforeEach(() => {
    experimental.serverRenderFirstSections = true
  })

  afterEach(() => {
    experimental.serverRenderFirstSections = false
  })

  it('renders the header and the first page section, and keeps the rest lazy', () => {
    const { container } = renderPage([
      { name: 'Hero', data: {} },
      { name: 'ProductShelf', data: {} },
    ])

    expect(container.textContent).toContain('alert')
    expect(container.textContent).toContain('navbar')
    expect(container.textContent).toContain('hero')
    expect(container.textContent).not.toContain('shelf')
    expect(container.textContent).not.toContain('footer')
    // Sections that only open on demand keep their own gating.
    expect(container.textContent).not.toContain('cart sidebar')
  })

  it('keeps the product gallery lazy when it is the first page section', () => {
    const { container } = renderPage([{ name: 'ProductGallery', data: {} }])

    expect(container.textContent).toContain('navbar')
    expect(container.textContent).not.toContain('gallery')
  })

  it('does nothing on pages that do not opt in (PDP)', () => {
    const { container } = renderPage([{ name: 'Hero', data: {} }], false)

    expect(container.textContent).not.toContain('navbar')
    expect(container.textContent).not.toContain('hero')
  })

  it('works with the main landmark on: the first page section is inside main', () => {
    experimental.mainLandmark = true
    try {
      const { container } = renderPage([
        { name: 'Hero', data: {} },
        { name: 'ProductShelf', data: {} },
      ])
      const main = container.querySelector('main') as HTMLElement

      expect(main.textContent).toContain('hero')
      expect(main.textContent).not.toContain('shelf')
      expect(main.contains(container.querySelector('nav'))).toBe(false)
    } finally {
      experimental.mainLandmark = false
    }
  })

  it('does nothing with the flag off (default)', () => {
    experimental.serverRenderFirstSections = false
    const { container } = renderPage([{ name: 'Hero', data: {} }])

    expect(container.textContent).not.toContain('navbar')
    expect(container.textContent).not.toContain('hero')
  })
})

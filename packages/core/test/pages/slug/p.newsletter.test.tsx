import { describe, expect, it, vi } from 'vitest'

const { loaders, BannerNewsletter, Newsletter } = vi.hoisted(() => ({
  loaders: [] as Array<() => Promise<unknown>>,
  BannerNewsletter: function BannerNewsletter() {},
  Newsletter: function Newsletter() {},
}))

vi.mock('next/dynamic', () => ({
  __esModule: true,
  default: (loader: () => Promise<unknown>) => {
    loaders.push(loader)
    const Dynamic = () => null
    return Dynamic
  },
}))

vi.mock('src/components/sections/BannerNewsletter/BannerNewsletter', () => ({
  __esModule: true,
  default: BannerNewsletter,
}))
vi.mock(
  'src/components/sections/Newsletter/OverriddenDefaultNewsletter',
  () => ({ OverriddenDefaultNewsletter: Newsletter })
)

describe('PDP newsletter sections', () => {
  it('loads BannerNewsletter and Newsletter on demand', async () => {
    await import('src/pages/[slug]/p')

    // Runs every `next/dynamic` loader the page's module graph registered and
    // looks for the two sections by reference, so the check doesn't depend on
    // how the import is written.
    const results = await Promise.allSettled(loaders.map((load) => load()))
    const components = results.flatMap((result) => {
      if (result.status !== 'fulfilled') return []
      const value = result.value as { default?: unknown } | undefined
      return [value, value?.default]
    })

    expect(components).toContain(BannerNewsletter)
    expect(components).toContain(Newsletter)
    // Importing the page and every lazy section it registers is slow.
  }, 30_000)
})

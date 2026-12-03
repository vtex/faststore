import { describe, expect, it } from 'vitest'
import { getOptimizePackageImports } from '../../src/utils/optimizePackageImports'

const withPackages = (optimizePackageImports: unknown) => ({
  experimental: { optimizePackageImports },
})

describe('getOptimizePackageImports', () => {
  it('returns the package names from the discovery config', () => {
    expect(
      getOptimizePackageImports(withPackages(['my-icons', '@acme/ui']))
    ).toEqual({ packages: ['my-icons', '@acme/ui'], warning: undefined })
  })

  it('returns nothing when the key is missing or empty', () => {
    expect(getOptimizePackageImports({})).toEqual({
      packages: [],
      warning: undefined,
    })
    expect(getOptimizePackageImports(undefined)).toEqual({
      packages: [],
      warning: undefined,
    })
    expect(getOptimizePackageImports(withPackages([]))).toEqual({
      packages: [],
      warning: undefined,
    })
    expect(getOptimizePackageImports(withPackages(null))).toEqual({
      packages: [],
      warning: undefined,
    })
  })

  it('trims names and removes duplicates', () => {
    expect(
      getOptimizePackageImports(
        withPackages([' my-icons ', 'my-icons', '@acme/ui'])
      ).packages
    ).toEqual(['my-icons', '@acme/ui'])
  })

  it('ignores invalid entries with a warning', () => {
    const { packages, warning } = getOptimizePackageImports(
      withPackages(['my-icons', '', 42, null])
    )

    expect(packages).toEqual(['my-icons'])
    expect(warning).toContain('Ignored: "", 42, null')
  })

  it('ignores a value that is not a list, with a warning', () => {
    const { packages, warning } = getOptimizePackageImports(
      withPackages('my-icons')
    )

    expect(packages).toEqual([])
    expect(warning).toContain('must be a list of package names')
    expect(warning).toContain('"my-icons"')
  })
})

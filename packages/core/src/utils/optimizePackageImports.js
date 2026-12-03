/**
 * Reads `experimental.optimizePackageImports` from the store's discovery
 * config: the packages whose barrel files Next.js should resolve to the
 * modules a page actually imports. Packages that re-export everything from an
 * index file and don't declare `sideEffects: false` (common in icon libraries)
 * otherwise end up whole in the bundle. Next.js adds its own default list on
 * top of these.
 *
 * Returns the valid package names, without duplicates, and a warning when the
 * value or some of its entries had to be ignored.
 */
function getOptimizePackageImports(config) {
  const value = config?.experimental?.optimizePackageImports

  if (value === undefined || value === null) {
    return { packages: [], warning: undefined }
  }

  if (!Array.isArray(value)) {
    return {
      packages: [],
      warning:
        '[FastStore] experimental.optimizePackageImports must be a list of package names ' +
        `(e.g. ['my-icons']). The current value was ignored: ${JSON.stringify(value)}`,
    }
  }

  const packages = []
  const ignored = []

  for (const entry of value) {
    const name = typeof entry === 'string' ? entry.trim() : ''

    if (!name) {
      ignored.push(entry)
    } else if (!packages.includes(name)) {
      packages.push(name)
    }
  }

  return {
    packages,
    warning:
      ignored.length > 0
        ? '[FastStore] experimental.optimizePackageImports only accepts non-empty package names. ' +
          `Ignored: ${ignored.map((entry) => JSON.stringify(entry)).join(', ')}`
        : undefined,
  }
}

module.exports = { getOptimizePackageImports }

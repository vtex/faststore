const path = require('node:path')

/**
 * Loads `@vtex/client-cp` as `@faststore/core` resolves it. In a store's
 * `.faststore` copy it is a dependency of core only, so with a strict layout
 * (e.g. pnpm without hoisting) a bare `require` from `fromDir` fails.
 *
 * Only next.config.js uses this: it is kept out of the modules the Next.js
 * bundle imports because of the dynamic require.
 */
function loadClientCP(fromDir) {
  const paths = [fromDir]
  try {
    // Core's own copy goes first, so the check uses the client core uses.
    paths.unshift(
      path.dirname(require.resolve('@faststore/core', { paths: [fromDir] }))
    )
  } catch {
    // Inside the core package itself (monorepo), fromDir already resolves it.
  }

  const clientCP = require(require.resolve('@vtex/client-cp', { paths }))
  return clientCP.default ?? clientCP
}

module.exports = { loadClientCP }

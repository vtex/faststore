import Module, { createRequire } from 'node:module'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requireFromTest = createRequire(import.meta.url)
const NEXT_CONFIG = requireFromTest.resolve('../next.config.js')
const DISCOVERY_CONFIG = requireFromTest.resolve('../discovery.config.js')
const CLIENT_CP = requireFromTest.resolve('@vtex/client-cp')

type ModuleInternals = typeof Module & {
  _resolveFilename: (request: string, ...rest: unknown[]) => string
}
const moduleInternals = Module as ModuleInternals
const originalResolve = moduleInternals._resolveFilename

const loadNextConfig = () => {
  delete requireFromTest.cache[NEXT_CONFIG]
  return requireFromTest(NEXT_CONFIG) as (phase: string) => Promise<unknown>
}

describe('next.config.js', () => {
  let contentSource: unknown

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    delete process.env.FASTSTORE_CP_CONTENT_CHECKED
    contentSource = requireFromTest(DISCOVERY_CONFIG).contentSource
  })

  afterEach(() => {
    moduleInternals._resolveFilename = originalResolve
    requireFromTest(DISCOVERY_CONFIG).contentSource = contentSource
    delete requireFromTest.cache[CLIENT_CP]
    delete process.env.FASTSTORE_CP_CONTENT_CHECKED
    vi.restoreAllMocks()
  })

  // In .faststore, `next` may be installed only under
  // @faststore/core/node_modules, so it does not resolve from this file.
  it('loads when `next` cannot be resolved', async () => {
    moduleInternals._resolveFilename = function (request, ...rest) {
      if (request === 'next' || request.startsWith('next/')) {
        throw Object.assign(new Error(`Cannot find module '${request}'`), {
          code: 'MODULE_NOT_FOUND',
        })
      }
      return originalResolve.call(this, request, ...rest)
    }

    const config = await loadNextConfig()('phase-production-build')

    expect(config).toHaveProperty('images')
  })

  it('warns about missing content only in the production build of a CP store', async () => {
    requireFromTest(DISCOVERY_CONFIG).contentSource = {
      type: 'CP',
      project: 'new-project',
    }
    const listEntries = vi.fn(async () => ({ entries: [] }))
    requireFromTest(CLIENT_CP)
    requireFromTest.cache[CLIENT_CP].exports = {
      default: class {
        listEntries = listEntries
      },
    }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const nextConfig = loadNextConfig()

    await nextConfig('phase-development-server')
    expect(listEntries).not.toHaveBeenCalled()

    await nextConfig('phase-production-build')
    await nextConfig('phase-production-build')

    expect(listEntries).toHaveBeenCalledTimes(4)
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'Missing content types: plp, pdp, home, globalSections'
      )
    )
  })
})

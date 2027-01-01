import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as config from './config'
import {
  runContentPlatformCheck,
  FAIL_ON_MISSING_CONTENT_ENV,
  checkCpContentEnv,
  MISSING_CONTENT_EXIT_CODE,
  failsOnMissingContent,
  readContentPlatformCheckResult,
  reportContentPlatformContent,
} from './contentPlatformCheck'
import * as directory from './directory'
import { logger } from './logger'

const CORE_CHECK_MODULE = fileURLToPath(
  new URL(
    '../../../core/src/utils/contentPlatformBuildCheck.js',
    import.meta.url
  )
)

const REQUIRED = ['plp', 'pdp', 'home', 'globalSections', 'search']

type ListParams = { accountName: string; storeId: string; contentType: string }
type ListEntries = (params: ListParams) => Promise<{ entries: unknown[] }>

declare global {
  // The fake client reads its behaviour from here.
  var __fakeListEntries: ListEntries | undefined
  var __fakeBuildEnv: Record<string, string> | undefined
  var __loadEnvConfigCalls: Array<{ dir: string; dev: boolean }> | undefined
}

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

/**
 * An installed @faststore/core with the real rule, and a fake
 * @vtex/client-cp visible only from core, as in a store with a strict layout.
 */
function coreTree(root: string) {
  const coreDir = path.join(root, 'node_modules', '@faststore', 'core')
  write(
    path.join(coreDir, 'package.json'),
    JSON.stringify({ name: '@faststore/core', main: 'index.js' })
  )
  write(
    path.join(coreDir, 'src', 'utils', 'contentPlatformBuildCheck.js'),
    fs.readFileSync(CORE_CHECK_MODULE, 'utf8')
  )

  const clientDir = path.join(coreDir, 'node_modules', '@vtex', 'client-cp')
  write(
    path.join(clientDir, 'package.json'),
    JSON.stringify({ name: '@vtex/client-cp', main: 'index.js' })
  )
  write(
    path.join(clientDir, 'index.js'),
    `exports.default = class ClientCP {
      constructor(options) { this.options = options }
      listEntries(params) { return globalThis.__fakeListEntries(params) }
    }\n`
  )

  // A fake Next whose @next/env applies globalThis.__fakeBuildEnv.
  const nextDir = path.join(coreDir, 'node_modules', 'next')
  write(
    path.join(nextDir, 'package.json'),
    JSON.stringify({ name: 'next', main: 'index.js' })
  )
  const nextEnvDir = path.join(nextDir, 'node_modules', '@next', 'env')
  write(
    path.join(nextEnvDir, 'package.json'),
    JSON.stringify({ name: '@next/env', main: 'index.js' })
  )
  write(
    path.join(nextEnvDir, 'index.js'),
    `exports.loadEnvConfig = (dir, dev) => {
      globalThis.__loadEnvConfigCalls = [...(globalThis.__loadEnvConfigCalls ?? []), { dir, dev }]
      Object.assign(process.env, globalThis.__fakeBuildEnv ?? {})
    }\n`
  )

  return coreDir
}

const storeConfig = (project: string, type = 'CP') => ({
  api: { storeId: 'storeaccount' },
  contentSource: { type, project },
})

const publishedIn =
  (published: Record<string, string[]>): ListEntries =>
  async ({ accountName, storeId, contentType }) => ({
    entries: (published[`${accountName}/${storeId}`] ?? []).includes(
      contentType
    )
      ? [{ id: contentType }]
      : [],
  })

describe('runContentPlatformCheck', () => {
  let root: string
  let coreDir: string

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cp-')))
    coreDir = coreTree(root)
  })

  afterEach(() => {
    globalThis.__fakeListEntries = undefined
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('reports only the passed line when every required type has content', async () => {
    globalThis.__fakeListEntries = vi.fn(
      publishedIn({ 'storeaccount/my-project': REQUIRED })
    )

    await expect(
      runContentPlatformCheck({ config: storeConfig('my-project'), coreDir })
    ).resolves.toEqual({
      missing: [],
      warnings: [],
      info: [
        'Content Platform content check passed for account "storeaccount" (api.storeId) and project "my-project" (contentSource.project).',
      ],
    })
    expect(globalThis.__fakeListEntries).toHaveBeenCalledTimes(7)
  })

  it('reports the pair the runtime reads when only the project was changed', async () => {
    globalThis.__fakeListEntries = publishedIn({
      'storeaccount/old-project': REQUIRED,
      'otheraccount/new-project': REQUIRED,
    })

    const {
      warnings: [message],
    } = await runContentPlatformCheck({
      config: storeConfig('new-project'),
      coreDir,
    })

    expect(message).toContain('account "storeaccount" (api.storeId)')
    expect(message).toContain('project "new-project" (contentSource.project)')
    expect(message).toContain(
      'Missing content types: plp, pdp, home, globalSections, search.'
    )
  })

  it('names only the missing types when content is partially published', async () => {
    globalThis.__fakeListEntries = publishedIn({
      'storeaccount/my-project': ['home', 'globalSections', 'search'],
    })

    const {
      warnings: [message],
    } = await runContentPlatformCheck({
      config: storeConfig('my-project'),
      coreDir,
    })

    expect(message).toContain('Missing content types: plp, pdp.')
  })

  it('reports a Content Platform error apart from missing content', async () => {
    globalThis.__fakeListEntries = async () => {
      throw new Error('Request failed with status 503: https://cp')
    }

    const { warnings, info } = await runContentPlatformCheck({
      config: storeConfig('my-project'),
      coreDir,
    })

    expect(info).toEqual([])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain(
      'Could not check the Content Platform content'
    )
    expect(warnings[0]).toContain('503')
  })

  it('queries nothing for a store that is not on the Content Platform', async () => {
    globalThis.__fakeListEntries = vi.fn(publishedIn({}))

    await expect(
      runContentPlatformCheck({
        config: storeConfig('my-project', 'CMS'),
        coreDir,
      })
    ).resolves.toEqual({ missing: [], warnings: [], info: [] })
    expect(globalThis.__fakeListEntries).not.toHaveBeenCalled()
  })

  it('loads nothing from core for a store that is not on the Content Platform', async () => {
    // A core without the rule: loading it would throw.
    await expect(
      runContentPlatformCheck({
        config: storeConfig('my-project', 'CMS'),
        coreDir: path.join(root, 'no-core'),
      })
    ).resolves.toEqual({ missing: [], warnings: [], info: [] })
  })

  it('matches the content source type ignoring case', async () => {
    globalThis.__fakeListEntries = vi.fn(
      publishedIn({ 'storeaccount/my-project': REQUIRED })
    )

    await runContentPlatformCheck({
      config: storeConfig('my-project', 'cp'),
      coreDir,
    })

    expect(globalThis.__fakeListEntries).toHaveBeenCalledTimes(7)
  })

  it('does nothing when the store config cannot be read', async () => {
    await expect(
      runContentPlatformCheck({ config: null, coreDir })
    ).resolves.toEqual({ missing: [], warnings: [], info: [] })
  })
})

describe('reportContentPlatformContent', () => {
  let root: string

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cp-')))
  })

  afterEach(() => {
    globalThis.__fakeListEntries = undefined
    globalThis.__fakeBuildEnv = undefined
    globalThis.__loadEnvConfigCalls = undefined
    delete process.env.FS_TEST_CP_PROJECT
    delete process.env[FAIL_ON_MISSING_CONTENT_ENV]
    fs.rmSync(root, { recursive: true, force: true })
    vi.restoreAllMocks()
  })

  const mockStore = (storeConfigValue: unknown, coreDir: string) => {
    vi.spyOn(config, 'getDiscoveryConfig').mockResolvedValue(
      storeConfigValue as Awaited<ReturnType<typeof config.getDiscoveryConfig>>
    )
    vi.spyOn(directory, 'withBasePath').mockReturnValue({
      coreDir,
      tmpDir: path.join(root, '.faststore'),
    } as ReturnType<typeof directory.withBasePath>)
  }

  it('loads the build env files before reading the store config', async () => {
    const coreDir = coreTree(root)
    mockStore(null, coreDir)
    // A config that picks its project from the environment.
    vi.spyOn(config, 'getDiscoveryConfig').mockImplementation(
      async () =>
        storeConfig(process.env.FS_TEST_CP_PROJECT ?? 'unset') as Awaited<
          ReturnType<typeof config.getDiscoveryConfig>
        >
    )
    globalThis.__fakeBuildEnv = { FS_TEST_CP_PROJECT: 'env-project' }
    globalThis.__fakeListEntries = vi.fn(
      publishedIn({ 'storeaccount/env-project': REQUIRED })
    )
    vi.spyOn(logger, 'info').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(0)
    expect(globalThis.__loadEnvConfigCalls).toEqual([
      { dir: path.join(root, '.faststore'), dev: false },
    ])
    expect(globalThis.__fakeListEntries).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 'env-project' })
    )
  })

  it('warns with the missing content', async () => {
    mockStore(storeConfig('new-project'), coreTree(root))
    globalThis.__fakeListEntries = publishedIn({})
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})

    await expect(reportContentPlatformContent(root)).resolves.toBe(0)

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('Missing content types')
  })

  it('reads the opt-in from the build env files', async () => {
    mockStore(storeConfig('new-project'), coreTree(root))
    globalThis.__fakeBuildEnv = { [FAIL_ON_MISSING_CONTENT_ENV]: 'true' }
    globalThis.__fakeListEntries = publishedIn({})
    vi.spyOn(logger, 'warn').mockImplementation(() => {})
    vi.spyOn(logger, 'error').mockImplementation(() => {})

    await expect(reportContentPlatformContent(root)).resolves.toBe(
      MISSING_CONTENT_EXIT_CODE
    )
  })

  it('fails on missing content when the store opted in', async () => {
    mockStore(storeConfig('new-project'), coreTree(root))
    globalThis.__fakeListEntries = publishedIn({})
    vi.spyOn(logger, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(logger, 'error').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(MISSING_CONTENT_EXIT_CODE)
    expect(error.mock.calls[0][0]).toContain(
      'FASTSTORE_FAIL_ON_MISSING_CP_CONTENT=true'
    )
  })

  it('fails when one type is missing and another could not be checked', async () => {
    mockStore(storeConfig('my-project'), coreTree(root))
    globalThis.__fakeListEntries = async ({ contentType }) => {
      if (contentType === 'home') throw new Error('timed out after 10000ms')
      return {
        entries: contentType === 'plp' ? [] : [{ id: contentType }],
      }
    }
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})
    vi.spyOn(logger, 'error').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(MISSING_CONTENT_EXIT_CODE)
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('does not fail on a Content Platform failure, even when opted in', async () => {
    mockStore(storeConfig('my-project'), coreTree(root))
    globalThis.__fakeListEntries = async () => {
      throw new Error('Request failed with status 503: https://cp')
    }
    vi.spyOn(logger, 'warn').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(0)
  })

  it('logs the passed line as info', async () => {
    mockStore(storeConfig('my-project'), coreTree(root))
    globalThis.__fakeListEntries = publishedIn({
      'storeaccount/my-project': REQUIRED,
    })
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})
    const info = vi.spyOn(logger, 'info').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(0)

    expect(warn).not.toHaveBeenCalled()
    expect(info).toHaveBeenCalledTimes(1)
    expect(info.mock.calls[0][0]).toContain(
      'Content Platform content check passed'
    )
  })

  it('warns instead of failing when the check itself breaks', async () => {
    // A core without the rule: loading it throws.
    mockStore(storeConfig('my-project'), path.join(root, 'no-core'))
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})

    await expect(
      reportContentPlatformContent(root, { failOnMissing: true })
    ).resolves.toBe(0)
    expect(warn.mock.calls[0][0]).toContain(
      'Could not check the Content Platform content'
    )
  })
})

describe('failsOnMissingContent', () => {
  it('is on only when the variable is "true"', () => {
    expect(
      failsOnMissingContent({ [FAIL_ON_MISSING_CONTENT_ENV]: 'true' })
    ).toBe(true)
    expect(failsOnMissingContent({ [FAIL_ON_MISSING_CONTENT_ENV]: '1' })).toBe(
      false
    )
    expect(failsOnMissingContent({})).toBe(false)
  })
})

describe('readContentPlatformCheckResult', () => {
  const result = (
    overrides: Partial<Parameters<typeof readContentPlatformCheckResult>[0]>
  ) =>
    readContentPlatformCheckResult({
      status: 0,
      signal: null,
      error: undefined,
      ...overrides,
    })

  it('fails only on the missing-content exit code', () => {
    expect(result({ status: MISSING_CONTENT_EXIT_CODE })).toEqual({
      fail: true,
    })
    expect(result({ status: 0 })).toEqual({ fail: false })
  })

  it('warns when the check could not run', () => {
    // 2 is what an oclif error exits with.
    expect(result({ status: 2 })).toEqual({
      fail: false,
      warning: expect.stringContaining('the check exited with code 2'),
    })
    expect(result({ status: null, signal: 'SIGTERM' })).toEqual({
      fail: false,
      warning: expect.stringContaining('stopped by SIGTERM'),
    })
    expect(
      result({ status: null, error: new Error('spawnSync node ETIMEDOUT') })
    ).toEqual({
      fail: false,
      warning: expect.stringContaining('ETIMEDOUT'),
    })
  })
})

describe('checkCpContentEnv', () => {
  it('runs the check with NODE_ENV=production, as next build does', () => {
    expect(
      checkCpContentEnv({ NODE_ENV: 'development', CUSTOM: 'kept' })
    ).toEqual({ NODE_ENV: 'production', CUSTOM: 'kept' })
  })
})

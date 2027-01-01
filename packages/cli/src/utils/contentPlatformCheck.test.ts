import fs from 'node:fs'
import nodeModule from 'node:module'
import os from 'node:os'
import path from 'node:path'

import {
  checkCpContentEnv,
  runContentPlatformCheck,
  warnOnMissingContentPlatformContent,
} from './contentPlatformCheck'
import * as directory from './directory'
import { logger } from './logger'

const CORE_CHECK_MODULE = path.resolve(
  __dirname,
  '../../../core/src/utils/contentPlatformBuildCheck.js'
)

const REQUIRED = ['plp', 'pdp', 'home', 'globalSections', 'search']

type ListParams = { accountName: string; storeId: string; contentType: string }
type ListEntries = (params: ListParams) => Promise<{ entries: unknown[] }>

declare global {
  // The fake client reads its behaviour from here.
  // eslint-disable-next-line no-var
  var __fakeListEntries: ListEntries | undefined
  // eslint-disable-next-line no-var
  var __fakeBuildEnv: Record<string, string> | undefined
  // eslint-disable-next-line no-var
  var __loadEnvConfigCalls: Array<{ dir: string; dev: boolean }> | undefined
}

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

/**
 * An installed @faststore/core with a fake @vtex/client-cp visible only from
 * core, as in a store with a strict layout. With `withRule`, core has the real
 * rule; without it, core is an older 3.x release that predates the rule.
 */
function coreTree(root: string, { withRule = true } = {}) {
  const coreDir = path.join(root, 'node_modules', '@faststore', 'core')
  writeCore(coreDir, { withRule })
  writeClient(path.join(coreDir, 'node_modules', '@vtex', 'client-cp'))
  writeNext(path.join(coreDir, 'node_modules', 'next'))

  return coreDir
}

/** A fake Next whose @next/env applies globalThis.__fakeBuildEnv. */
function writeNext(nextDir: string) {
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
}

/**
 * An isolated pnpm install: `node_modules/@faststore/core` is a symlink into
 * `.pnpm`, and `@vtex/client-cp` sits beside the real core package there, out
 * of reach of the symlinked path.
 */
function pnpmCoreTree(root: string) {
  const virtualStore = path.join(
    root,
    'node_modules',
    '.pnpm',
    '@faststore+core@3.0.0',
    'node_modules'
  )
  const realCoreDir = path.join(virtualStore, '@faststore', 'core')
  writeCore(realCoreDir)
  writeClient(path.join(virtualStore, '@vtex', 'client-cp'))

  const coreDir = path.join(root, 'node_modules', '@faststore', 'core')
  fs.mkdirSync(path.dirname(coreDir), { recursive: true })
  fs.symlinkSync(realCoreDir, coreDir, 'junction')

  return coreDir
}

function writeCore(coreDir: string, { withRule = true } = {}) {
  write(
    path.join(coreDir, 'package.json'),
    JSON.stringify({ name: '@faststore/core', main: 'index.js' })
  )
  if (withRule) {
    write(
      path.join(coreDir, 'src', 'utils', 'contentPlatformBuildCheck.js'),
      fs.readFileSync(CORE_CHECK_MODULE, 'utf8')
    )
  }
}

function writeClient(clientDir: string) {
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

const makeTmpRoot = () =>
  fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cp-')))

describe('runContentPlatformCheck', () => {
  let root: string
  let coreDir: string

  beforeEach(() => {
    root = makeTmpRoot()
    coreDir = coreTree(root)
  })

  afterEach(() => {
    globalThis.__fakeListEntries = undefined
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('reports nothing when every required type has content', async () => {
    globalThis.__fakeListEntries = jest.fn(
      publishedIn({ 'storeaccount/my-project': REQUIRED })
    )

    await expect(
      runContentPlatformCheck({ config: storeConfig('my-project'), coreDir })
    ).resolves.toEqual({
      warnings: [],
      info: [
        'Content Platform content check passed for account "storeaccount" (api.storeId) and project "my-project" (contentSource.project).',
      ],
    })
    expect(globalThis.__fakeListEntries).toHaveBeenCalledTimes(5)
  })

  it('reports the pair the runtime reads when that pair is empty', async () => {
    // Content lives in the old project of the deploy account and in the new
    // project of another account; the deploy reads the new project with the
    // old account, which is empty.
    globalThis.__fakeListEntries = publishedIn({
      'storeaccount/old-project': REQUIRED,
      'otheraccount/new-project': REQUIRED,
    })

    const {
      warnings: [message],
      info,
    } = await runContentPlatformCheck({
      config: storeConfig('new-project'),
      coreDir,
    })

    expect(info).toEqual([])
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

    const { warnings: messages, info } = await runContentPlatformCheck({
      config: storeConfig('my-project'),
      coreDir,
    })

    expect(info).toEqual([])
    expect(messages).toHaveLength(1)
    expect(messages[0]).toContain(
      'Could not check the Content Platform content'
    )
    expect(messages[0]).toContain('503')
  })

  it('queries nothing for a store that is not on the Content Platform', async () => {
    globalThis.__fakeListEntries = jest.fn(publishedIn({}))

    await expect(
      runContentPlatformCheck({
        config: storeConfig('my-project', 'CMS'),
        coreDir,
      })
    ).resolves.toEqual({ warnings: [], info: [] })
    expect(globalThis.__fakeListEntries).not.toHaveBeenCalled()
  })

  it('loads nothing from core for a store that is not on the Content Platform', async () => {
    // Loading anything from this core would throw: it does not exist.
    await expect(
      runContentPlatformCheck({
        config: storeConfig('my-project', 'CMS'),
        coreDir: path.join(root, 'no-core'),
      })
    ).resolves.toEqual({ warnings: [], info: [] })
  })

  it('loads the client from beside core when core is a pnpm symlink', async () => {
    // Jest's own createRequire resolves real paths, which hides the bug in
    // Node's: check that core's real path is what reaches createRequire.
    const createRequire = jest.spyOn(nodeModule, 'createRequire')
    const coreDir = pnpmCoreTree(path.join(root, 'pnpm-store'))
    globalThis.__fakeListEntries = jest.fn(publishedIn({}))

    const { warnings } = await runContentPlatformCheck({
      config: storeConfig('my-project'),
      coreDir,
    })

    expect(createRequire).toHaveBeenCalledWith(
      path.join(fs.realpathSync(coreDir), 'package.json')
    )
    expect(fs.realpathSync(coreDir)).not.toBe(coreDir)
    expect(globalThis.__fakeListEntries).toHaveBeenCalledTimes(5)
    expect(warnings[0]).toContain('Missing content types')
    createRequire.mockRestore()
  })

  it('does nothing when the store config cannot be read', async () => {
    await expect(
      runContentPlatformCheck({ config: null, coreDir })
    ).resolves.toEqual({ warnings: [], info: [] })
  })

  it('reports no info line from a core whose rule predates it', async () => {
    write(
      path.join(coreDir, 'src', 'utils', 'contentPlatformBuildCheck.js'),
      `exports.checkContentPlatformContent = async () => ({
        missing: [], failed: [], messages: [],
      })\n`
    )

    await expect(
      runContentPlatformCheck({ config: storeConfig('my-project'), coreDir })
    ).resolves.toEqual({ warnings: [], info: [] })
  })
})

describe('warnOnMissingContentPlatformContent', () => {
  let root: string
  let tmpDir: string

  beforeEach(() => {
    root = makeTmpRoot()
    tmpDir = path.join(root, '.faststore')
  })

  afterEach(() => {
    globalThis.__fakeListEntries = undefined
    globalThis.__fakeBuildEnv = undefined
    globalThis.__loadEnvConfigCalls = undefined
    delete process.env.FS_TEST_CP_PROJECT
    fs.rmSync(root, { recursive: true, force: true })
    jest.restoreAllMocks()
  })

  /**
   * A store whose merged `.faststore/discovery.config.js` is `config` (a
   * string is written as the file's source), with core at `coreDir`.
   */
  const mockStore = (config: unknown, coreDir: string | null) => {
    if (config !== undefined) {
      write(
        path.join(tmpDir, 'discovery.config.js'),
        typeof config === 'string'
          ? config
          : `module.exports = ${JSON.stringify(config)}\n`
      )
    }
    jest.spyOn(directory, 'getTmpDir').mockReturnValue(tmpDir)
    jest.spyOn(directory, 'findCoreDir').mockReturnValue(coreDir)
  }

  it('loads the build env files before reading the store config', async () => {
    // A config that picks its project from the environment.
    mockStore(
      `module.exports = ${JSON.stringify(storeConfig('unset'))}
module.exports.contentSource.project = process.env.FS_TEST_CP_PROJECT ?? 'unset'\n`,
      coreTree(root)
    )
    globalThis.__fakeBuildEnv = { FS_TEST_CP_PROJECT: 'env-project' }
    globalThis.__fakeListEntries = jest.fn(
      publishedIn({ 'storeaccount/env-project': REQUIRED })
    )
    const warn = spyWarn()
    const info = jest.spyOn(logger, 'info').mockImplementation(() => undefined)

    await warnOnMissingContentPlatformContent(root)

    expect(globalThis.__loadEnvConfigCalls).toEqual([
      { dir: tmpDir, dev: false },
    ])
    expect(globalThis.__fakeListEntries).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 'env-project' })
    )
    expect(warn).not.toHaveBeenCalled()
    expect(info.mock.calls[0][0]).toContain('project "env-project"')
  })

  it('warns instead of failing when no core is installed', async () => {
    mockStore(storeConfig('my-project'), null)
    const warn = spyWarn()

    await expect(
      warnOnMissingContentPlatformContent(root)
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain(
      'Could not check the Content Platform content: @faststore/core is not installed'
    )
  })

  it('prints nothing for a store off the Content Platform with no core', async () => {
    mockStore(storeConfig('my-project', 'CMS'), null)
    const warn = spyWarn()

    await warnOnMissingContentPlatformContent(root)

    expect(warn).not.toHaveBeenCalled()
  })

  const spyWarn = () =>
    jest.spyOn(logger, 'warn').mockImplementation(() => undefined)

  it('warns with the missing content', async () => {
    mockStore(storeConfig('new-project'), coreTree(root))
    globalThis.__fakeListEntries = publishedIn({})
    const warn = spyWarn()
    const info = jest.spyOn(logger, 'info').mockImplementation(() => undefined)

    await warnOnMissingContentPlatformContent(root)

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('Missing content types')
    expect(info).not.toHaveBeenCalled()
  })

  it('logs the passed line when every required type has content', async () => {
    mockStore(storeConfig('my-project'), coreTree(root))
    globalThis.__fakeListEntries = publishedIn({
      'storeaccount/my-project': REQUIRED,
    })
    const warn = spyWarn()
    const info = jest.spyOn(logger, 'info').mockImplementation(() => undefined)

    await warnOnMissingContentPlatformContent(root)

    expect(warn).not.toHaveBeenCalled()
    expect(info).toHaveBeenCalledTimes(1)
    expect(info.mock.calls[0][0]).toContain(
      'Content Platform content check passed for account "storeaccount"'
    )
  })

  it('prints nothing when generate wrote no store config', async () => {
    mockStore(undefined, coreTree(root))
    globalThis.__fakeListEntries = jest.fn(publishedIn({}))
    const warn = spyWarn()

    await warnOnMissingContentPlatformContent(root)

    expect(warn).not.toHaveBeenCalled()
    expect(globalThis.__fakeListEntries).not.toHaveBeenCalled()
  })

  it('warns instead of failing when the check itself breaks', async () => {
    // No core at all: loading the rule throws.
    mockStore(storeConfig('my-project'), path.join(root, 'no-core'))
    const warn = spyWarn()

    await expect(
      warnOnMissingContentPlatformContent(root)
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain(
      'Could not check the Content Platform content'
    )
  })

  it('warns instead of failing when core predates the rule', async () => {
    mockStore(storeConfig('my-project'), coreTree(root, { withRule: false }))
    globalThis.__fakeListEntries = jest.fn(publishedIn({}))
    const warn = spyWarn()

    await expect(
      warnOnMissingContentPlatformContent(root)
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain(
      'Could not check the Content Platform content'
    )
    expect(globalThis.__fakeListEntries).not.toHaveBeenCalled()
  })

  it('prints nothing for a store off the Content Platform on a core that predates the rule', async () => {
    mockStore(
      storeConfig('my-project', 'CMS'),
      coreTree(root, { withRule: false })
    )
    globalThis.__fakeListEntries = jest.fn(publishedIn({}))
    const warn = spyWarn()

    await warnOnMissingContentPlatformContent(root)

    expect(warn).not.toHaveBeenCalled()
    expect(globalThis.__fakeListEntries).not.toHaveBeenCalled()
  })
})

describe('checkCpContentEnv', () => {
  it('runs the check with NODE_ENV=production, as next build does', () => {
    expect(
      checkCpContentEnv({ NODE_ENV: 'development', CUSTOM: 'kept' })
    ).toEqual({ NODE_ENV: 'production', CUSTOM: 'kept' })
  })
})

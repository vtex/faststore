import chalk from 'chalk'
import { existsSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

import { findCoreDir, getTmpDir } from './directory'
import { logger } from './logger'

/** Where @faststore/core keeps the rule, relative to the package root. */
const CHECK_MODULE_PATH = path.join(
  'src',
  'utils',
  'contentPlatformBuildCheck.js'
)

type ContentPlatformCheckResult = {
  missing: string[]
  failed: Array<{ contentType: string; reason: string }>
  messages: string[]
  /** Absent from cores that predate the passed line. */
  info?: string[]
}

export type ContentPlatformCheckReport = {
  warnings: string[]
  info: string[]
}

type ContentPlatformCheckModule = {
  checkContentPlatformContent: (args: {
    config: unknown
    client: unknown
    timeoutMs?: number
  }) => Promise<ContentPlatformCheckResult>
}

export type StoreConfig =
  | {
      api?: { storeId?: string }
      contentSource?: { type?: unknown; project?: string }
    }
  | null
  | undefined

/**
 * Whether the store reads its content from the Content Platform. Checked here,
 * before anything is loaded from core: the CLI accepts any 3.x core, and an
 * older one has no rule to load, which must not warn stores that are not on
 * the Content Platform.
 */
export function isContentPlatformStore(config: StoreConfig) {
  const type = config?.contentSource?.type
  return typeof type === 'string' && type.toLowerCase() === 'cp'
}

/**
 * Reads the merged store config (`.faststore/discovery.config.js`), the same
 * file `next.config.js` loads. Returns null when `generate` did not write it.
 */
export function readStoreConfig(tmpDir: string): StoreConfig {
  const configPath = path.join(tmpDir, 'discovery.config.js')
  if (!existsSync(configPath)) return null

  return createRequire(configPath)(configPath)
}

/**
 * Checks that the store's Content Platform account/project pair has the
 * content types it cannot render without. The rule and `@vtex/client-cp` come
 * from the installed @faststore/core, so the check reads the same pair as the
 * runtime and adds no dependency here.
 *
 * Returns the warnings and info lines to report, both empty when the store is
 * not on the Content Platform or its config cannot be read.
 */
export async function runContentPlatformCheck({
  config,
  coreDir,
  timeoutMs,
}: {
  config: StoreConfig
  coreDir: string
  timeoutMs?: number
}): Promise<ContentPlatformCheckReport> {
  if (!isContentPlatformStore(config)) return { warnings: [], info: [] }

  // The real path: createRequire does not follow symlinks, and in an isolated
  // pnpm install core's dependencies sit beside the real package, where the
  // symlinked node_modules/@faststore/core cannot see them.
  const realCoreDir = realpathSync(coreDir)
  const requireFromCore = createRequire(path.join(realCoreDir, 'package.json'))
  const check: ContentPlatformCheckModule = requireFromCore(
    path.join(realCoreDir, CHECK_MODULE_PATH)
  )

  const clientModule = requireFromCore('@vtex/client-cp')
  const ClientCP = clientModule.default ?? clientModule
  const { messages, info } = await check.checkContentPlatformContent({
    config,
    client: new ClientCP({ tenant: config?.api?.storeId }),
    timeoutMs,
  })

  return { warnings: messages, info: info ?? [] }
}

/**
 * Loads the `.env*` files of the generated project the way `next build` does
 * (production mode, existing variables win), with the `@next/env` of the
 * installed Next, so a discovery.config.js that reads `process.env` resolves
 * the same pair as the build. Does nothing if Next cannot be resolved.
 */
export function loadNextBuildEnv(tmpDir: string, coreDir: string) {
  try {
    const requireFromCore = createRequire(
      path.join(realpathSync(coreDir), 'package.json')
    )
    const requireFromNext = createRequire(
      requireFromCore.resolve('next/package.json')
    )
    const { loadEnvConfig } = requireFromNext('@next/env')
    loadEnvConfig(tmpDir, false, { info: () => {}, error: () => {} })
  } catch {
    // The check still runs with the environment the build was started with.
  }
}

/** The environment `check-cp-content` runs with: the one `next build` sets. */
export function checkCpContentEnv(
  env: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  return { ...env, NODE_ENV: 'production' }
}

/**
 * Build step (SO-741, phase 1): warns when required Content Platform content
 * is missing. It never fails the build, whatever goes wrong.
 */
export async function warnOnMissingContentPlatformContent(basePath: string) {
  try {
    const tmpDir = getTmpDir()
    // findCoreDir, not withBasePath: withBasePath does not return when there
    // is no core. The env files load before the config is read, since the
    // config may read them; only @next/env is loaded for that, and silently,
    // so stores off the Content Platform still see nothing.
    const coreDir = findCoreDir(basePath)
    if (coreDir) loadNextBuildEnv(tmpDir, coreDir)

    const config = readStoreConfig(tmpDir)
    if (!isContentPlatformStore(config)) return
    if (!coreDir) throw new Error('@faststore/core is not installed')

    const { warnings, info } = await runContentPlatformCheck({
      config,
      coreDir,
    })

    for (const message of warnings) {
      logger.warn(`${chalk.yellow('warning')} - ${message}`)
    }
    for (const message of info) {
      logger.info(`${chalk.blue('info')} - ${message}`)
    }
  } catch (error) {
    logger.warn(
      `${chalk.yellow('warning')} - Could not check the Content Platform content: ${
        error instanceof Error ? error.message : String(error)
      }. The build continues without this check.`
    )
  }
}

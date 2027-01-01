import chalk from 'chalk'
import type { SpawnSyncReturns } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'

import { getDiscoveryConfig } from './config'
import { withBasePath } from './directory'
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
  info?: string[]
}

type ContentPlatformCheckReport = {
  /** Required content types the pair has no entries for. */
  missing: string[]
  /** Missing content or a failed check, logged as warnings. */
  warnings: string[]
  /** The line logged when every required type has content. */
  info: string[]
}

const NOTHING_TO_REPORT: ContentPlatformCheckReport = {
  missing: [],
  warnings: [],
  info: [],
}

/** Setting it to `true` makes missing Content Platform content fail the build. */
export const FAIL_ON_MISSING_CONTENT_ENV =
  'FASTSTORE_FAIL_ON_MISSING_CP_CONTENT'

/**
 * Exit code of `check-cp-content` when required content is missing and the
 * store opted in to failing. Node uses 1 and 3-14, oclif's CLIError 2, and a
 * signal 128 + n, so no tooling failure can produce it.
 */
export const MISSING_CONTENT_EXIT_CODE = 42

export function failsOnMissingContent(env: NodeJS.ProcessEnv = process.env) {
  return env[FAIL_ON_MISSING_CONTENT_ENV] === 'true'
}

type ContentPlatformCheckModule = {
  checkContentPlatformContent: (args: {
    config: unknown
    client: unknown
    timeoutMs?: number
  }) => Promise<ContentPlatformCheckResult>
}

type StoreConfig =
  | {
      api?: { storeId?: string }
      contentSource?: { type?: unknown }
    }
  | null
  | undefined

/**
 * Whether the store reads its content from the Content Platform, compared
 * ignoring case. Checked here, before anything is loaded from core, so a store
 * that is not on the Content Platform never depends on the core module.
 */
export function isContentPlatformStore(config: StoreConfig) {
  const type = config?.contentSource?.type
  return typeof type === 'string' && type.toLowerCase() === 'cp'
}

/**
 * Checks that the store's Content Platform account/project pair has the
 * content types it cannot render without. The rule and `@vtex/client-cp` come
 * from the installed @faststore/core, which the CLI pins to its own version,
 * so the check reads the same pair as the runtime and adds no dependency here.
 *
 * Returns the lines to report, both empty when the store is not on the Content
 * Platform.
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
  if (!isContentPlatformStore(config)) return NOTHING_TO_REPORT

  const requireFromCore = createRequire(path.join(coreDir, 'package.json'))
  const check: ContentPlatformCheckModule = requireFromCore(
    path.join(coreDir, CHECK_MODULE_PATH)
  )

  const clientModule = requireFromCore('@vtex/client-cp')
  const ClientCP = clientModule.default ?? clientModule
  const {
    missing = [],
    messages,
    info = [],
  } = await check.checkContentPlatformContent({
    config,
    client: new ClientCP({ tenant: config?.api?.storeId }),
    timeoutMs,
  })

  return { missing, warnings: messages, info }
}

/**
 * Loads the `.env*` files of the generated project the way `next build` does
 * (production mode, existing variables win), with the `@next/env` of the
 * installed Next, so a discovery.config.js that reads `process.env` resolves
 * the same pair as the build. Does nothing if Next cannot be resolved.
 */
export function loadNextBuildEnv(tmpDir: string, coreDir: string) {
  try {
    const requireFromCore = createRequire(path.join(coreDir, 'package.json'))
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

const couldNotCheck = (reason: string) =>
  `${chalk.yellow('warning')} - Could not check the Content Platform content: ${reason}. The build continues without this check.`

/**
 * Build step (SO-741, phase 1): reports missing Content Platform content and
 * returns the exit code for `check-cp-content`. Missing content only warns,
 * unless `failOnMissing` is set; then it returns MISSING_CONTENT_EXIT_CODE.
 * Without an explicit `failOnMissing`, it reads FASTSTORE_FAIL_ON_MISSING_CP_CONTENT
 * after loading the build env files, so the opt-in can live in them too.
 * Anything that keeps the check from running returns 0.
 */
export async function reportContentPlatformContent(
  basePath: string,
  { failOnMissing }: { failOnMissing?: boolean } = {}
): Promise<number> {
  let failsBuild = failOnMissing ?? false

  try {
    const { tmpDir, coreDir } = withBasePath(basePath)
    loadNextBuildEnv(tmpDir, coreDir)
    failsBuild = failOnMissing ?? failsOnMissingContent()

    const { missing, warnings, info } = await runContentPlatformCheck({
      config: (await getDiscoveryConfig(basePath)) as StoreConfig,
      coreDir,
    })

    for (const message of warnings) {
      logger.warn(`${chalk.yellow('warning')} - ${message}`)
    }
    for (const message of info) {
      logger.info(`${chalk.blue('info')} - ${message}`)
    }

    if (failsBuild && missing.length > 0) {
      logger.error(
        `${chalk.red('error')} - Required Content Platform content is missing (${missing.join(', ')}), and ${FAIL_ON_MISSING_CONTENT_ENV}=true fails the build on it.`
      )
      return MISSING_CONTENT_EXIT_CODE
    }
  } catch (error) {
    logger.warn(
      couldNotCheck(error instanceof Error ? error.message : String(error))
    )
  }

  return 0
}

/**
 * How `faststore build` reads the `check-cp-content` subprocess. Only
 * MISSING_CONTENT_EXIT_CODE fails the build. Any other exit code, a signal,
 * the timeout or a failure to start only warns, because a subprocess that
 * was killed may have printed nothing.
 */
export function readContentPlatformCheckResult(
  result: Pick<SpawnSyncReturns<unknown>, 'status' | 'signal' | 'error'>
): { fail: boolean; warning?: string } {
  if (result.status === MISSING_CONTENT_EXIT_CODE) return { fail: true }
  if (result.error) {
    return { fail: false, warning: couldNotCheck(result.error.message) }
  }
  if (result.signal) {
    return {
      fail: false,
      warning: couldNotCheck(`the check was stopped by ${result.signal}`),
    }
  }
  if (result.status !== 0) {
    return {
      fail: false,
      warning: couldNotCheck(`the check exited with code ${result.status}`),
    }
  }

  return { fail: false }
}

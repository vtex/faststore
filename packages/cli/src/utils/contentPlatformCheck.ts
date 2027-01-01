import chalk from 'chalk'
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
  /** Missing content or a failed check, logged as warnings. */
  warnings: string[]
  /** The line logged when every required type has content. */
  info: string[]
}

const NOTHING_TO_REPORT: ContentPlatformCheckReport = { warnings: [], info: [] }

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
  const { messages, info = [] } = await check.checkContentPlatformContent({
    config,
    client: new ClientCP({ tenant: config?.api?.storeId }),
    timeoutMs,
  })

  return { warnings: messages, info }
}

/**
 * Build step (SO-741, phase 1): warns when required Content Platform content
 * is missing. It never fails the build, whatever goes wrong.
 */
export async function warnOnMissingContentPlatformContent(basePath: string) {
  try {
    const { warnings, info } = await runContentPlatformCheck({
      config: (await getDiscoveryConfig(basePath)) as StoreConfig,
      coreDir: withBasePath(basePath).coreDir,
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

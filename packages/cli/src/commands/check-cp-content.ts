import { Args, Command } from '@oclif/core'

import {
  failsOnMissingContent,
  reportContentPlatformContent,
} from '../utils/contentPlatformCheck'
import { getBasePath } from '../utils/directory'

/**
 * Reports missing required content on a Content Platform store (SO-741,
 * phase 1): a warning, or exit code 42 with FASTSTORE_FAIL_ON_MISSING_CP_CONTENT=true. `faststore build` runs it in a subprocess with a hard timeout:
 * @vtex/client-cp cannot cancel a request, so a Content Platform that accepts
 * a connection and never answers would otherwise keep the build process alive.
 */
export default class CheckCpContent extends Command {
  static readonly hidden = true

  static readonly args = {
    path: Args.string({
      name: 'path',
      description:
        'The path where the FastStore being built is. Defaults to cwd.',
    }),
  }

  async run() {
    const { args } = await this.parse(CheckCpContent)

    const exitCode = await reportContentPlatformContent(
      getBasePath(args.path),
      { failOnMissing: failsOnMissingContent() }
    )

    // Exits even if a timed-out request still holds a socket open.
    process.exit(exitCode)
  }
}

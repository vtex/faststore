import { Args, Command } from '@oclif/core'

import { warnOnMissingContentPlatformContent } from '../utils/contentPlatformCheck'
import { getBasePath } from '../utils/directory'

/**
 * Warns when a Content Platform store is missing required content (SO-741,
 * phase 1). `faststore build` runs it in a subprocess with a hard timeout:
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

    await warnOnMissingContentPlatformContent(getBasePath(args.path))

    // Exits even if a timed-out request still holds a socket open.
    process.exit(0)
  }
}

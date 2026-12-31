import type { EntryPathParams } from '@vtex/client-cp'
import { contentSource } from 'discovery.config'
import type { Options } from 'src/server/cms'

function isContentPlatformParams(
  params: Options | EntryPathParams
): params is EntryPathParams {
  return 'accountName' in params
}

// client-cp names the Content Platform project `storeId`, which is easy to
// mistake for the account, so the message spells out both and where they come
// from in discovery.config.js.
function describeContentPlatformLookup({
  accountName,
  storeId,
  locale,
}: EntryPathParams): string {
  return ` (account: ${accountName}, project: ${storeId}, locale: ${
    locale ?? 'default'
  }). The account comes from api.storeId and the project from contentSource.project in discovery.config.js, which defaults to faststore when unset.`
}

export default class MissingContentError extends Error {
  constructor(params: Options | EntryPathParams) {
    const lookup = isContentPlatformParams(params)
      ? describeContentPlatformLookup(params)
      : '.'

    super(
      `Missing content on the ${contentSource.type} for content type ${
        params.contentType
      }${lookup} Add content before proceeding. Context: ${JSON.stringify(
        params,
        null,
        2
      )}`
    )
  }
}

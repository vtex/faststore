import type { AssignedOrdersEvents } from 'src/sdk/analytics/types'

type Sdk = typeof import('@faststore/sdk')

let sdkPromise: Promise<Sdk> | null = null

/** Loads the SDK chunk once; a failed load is retried on the next event. */
function loadSdk(): Promise<Sdk> {
  sdkPromise ??= import('@faststore/sdk').catch((error: unknown) => {
    sdkPromise = null
    throw error
  })

  return sdkPromise
}

/**
 * Sends an *Assigned to me* analytics event. Resolves once the event is
 * handed to the SDK, or once loading it failed: analytics is best effort, so
 * a failed chunk load never breaks the page.
 */
export function sendAssignedOrdersEvent(
  event: AssignedOrdersEvents
): Promise<void> {
  return loadSdk()
    .then(({ sendAnalyticsEvent }) => {
      sendAnalyticsEvent<AssignedOrdersEvents>(event)
    })
    .catch(() => {
      // Best effort: nothing to recover.
    })
}

/**
 * Resolves when `promise` settles or after `ms`, whichever comes first, so a
 * step that waits on analytics is never held up by a stalled chunk load.
 */
export function settleWithin(promise: Promise<unknown>, ms: number) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    const done = () => {
      clearTimeout(timer)
      resolve()
    }

    promise.then(done, done)
  })
}

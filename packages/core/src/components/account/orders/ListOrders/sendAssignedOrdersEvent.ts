import type { AssignedOrdersEvents } from 'src/sdk/analytics/types'

/**
 * Sends an *Assigned to me* analytics event. Resolves once the event is
 * handed to the SDK, or once loading it failed: analytics is best effort, so
 * a failed chunk load never breaks the page or blocks a navigation.
 */
export function sendAssignedOrdersEvent(
  event: AssignedOrdersEvents
): Promise<void> {
  return import('@faststore/sdk')
    .then(({ sendAnalyticsEvent }) => {
      sendAnalyticsEvent<AssignedOrdersEvents>(event)
    })
    .catch(() => {
      // Best effort: nothing to recover.
    })
}

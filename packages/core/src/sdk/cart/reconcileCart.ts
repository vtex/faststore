import type { Reconcile } from '@faststore/sdk'
import type { Cart } from '.'

/**
 * `messages` belong to the `validateCart` response that returned them. Keeping
 * the in-memory reference for a persisted list stops it from being shown again:
 * it only changes when a new validation sets it. An empty list is adopted, so a
 * tab that cleared the messages clears them in the others too.
 */
const keepInMemoryMessages: Reconcile<Cart> = (fromIDB, current) => ({
  ...fromIDB,
  messages: fromIDB.messages?.length ? current.messages : fromIDB.messages,
})

const rules: Reconcile<Cart>[] = [keepInMemoryMessages]

/**
 * Applied by `persisted()` to every cart read from IDB, on hydration and on the
 * `focus`/`visibilitychange` sync.
 */
export const reconcileCart: Reconcile<Cart> = (fromIDB, current) =>
  rules.reduce((cart, rule) => rule(cart, current), fromIDB)

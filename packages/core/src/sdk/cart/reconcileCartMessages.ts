import type { Cart } from '.'

/**
 * `messages` belong to the `validateCart` response that returned them, and the
 * next validation returns `null` once Checkout clears them. Keeping the
 * in-memory value (instead of the IDB one) on hydration and on the
 * `focus`/`visibilitychange` sync stops a persisted message from being shown
 * again: the reference only changes when a new validation sets it.
 *
 * `persisted()` does not validate what it hands over: IDB may hold `null` and
 * the store is empty when no default cart is configured, so those pass through.
 */
export const reconcileCartMessages = (
  fromIDB: Cart,
  current: Cart | undefined
): Cart => (fromIDB ? { ...fromIDB, messages: current?.messages } : fromIDB)

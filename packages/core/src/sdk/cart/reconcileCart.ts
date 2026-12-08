import type { Cart } from '.'

type CartRule = (fromIDB: Cart, current: Cart | undefined) => Cart

/**
 * `messages` belong to the `validateCart` response that returned them, and the
 * next validation returns `null` once Checkout clears them. Keeping the
 * in-memory reference stops a persisted message from being shown again: it
 * only changes when a new validation sets it.
 */
const keepInMemoryMessages: CartRule = (fromIDB, current) => ({
  ...fromIDB,
  messages: current?.messages,
})

const rules: CartRule[] = [keepInMemoryMessages]

/**
 * Applied by `persisted()` to every cart read from IDB (hydration and
 * `focus`/`visibilitychange` sync). IDB may hold `null` and the store is empty
 * when no default cart is configured, so those pass through.
 */
export const reconcileCart: CartRule = (fromIDB, current) =>
  fromIDB ? rules.reduce((cart, rule) => rule(cart, current), fromIDB) : fromIDB

import { set } from 'idb-keyval'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  type Cart,
  type CartItem,
  type Reconcile,
  createCartStore,
} from '../../src'
import { waitFor } from '../waitFor'

const item: CartItem = {
  id: 'test',
  quantity: 1,
}

const initialCart: Cart<CartItem> = {
  id: '',
  items: [],
}

const store = createCartStore(initialCart)

beforeEach(async () => {
  set(`fs::cart`, null)

  store.set(initialCart)

  await waitFor(() => expect(store.read()).toEqual(initialCart))
})

describe('CartStore', () => {
  it('uses initial cart state', () => {
    expect(store.read()).toEqual(initialCart)
  })

  it('initial cart meta state is set', () => {
    expect(store.isEmpty()).toBe(true)
  })
})

describe('addItem', () => {
  it('adds item to the cart', () => {
    store.addItem(item)

    expect(store.read().items).toHaveLength(1)

    store.addItem(item)

    expect(store.read().items).toHaveLength(1)
  })

  it('should not increment existing item quantity in the cart', () => {
    store.addItem(item)
    store.addItem(item)

    expect(store.read().items).toHaveLength(1)
  })
})

describe('updateItemQuantity', () => {
  it('removes item from cart when updating quantity to zero', async () => {
    const cart = {
      id: '',
      items: [item],
    }

    store.set(cart)

    await waitFor(() => expect(store.read()).toEqual(cart))

    expect(store.read().items).toHaveLength(1)

    store.updateItemQuantity(item.id, 0)

    expect(store.read().items).toHaveLength(0)
  })

  it('recalculates State when incrementing item quantity', () => {
    store.addItem(item)
    store.updateItemQuantity(item.id, 2)

    expect(store.read().items).toHaveLength(1)
    expect(store.read().items[0].quantity).toEqual(2)
  })
})

describe('removeItem', () => {
  it('should remove an item', () => {
    store.addItem(item)

    expect(store.read().items).toHaveLength(1)

    store.removeItem(item.id)

    expect(store.read().items).toHaveLength(0)
  })
})

describe('emptyCart', () => {
  it('updates cart meta state', () => {
    store.addItem(item)

    expect(store.read().items).toHaveLength(1)

    store.emptyCart()

    expect(store.read().items).toEqual([])
    expect(store.isEmpty()).toBe(true)
  })
})

describe('inCart', () => {
  it('should report items in cart', () => {
    store.addItem(item)

    expect(store.inCart(item.id)).toEqual(true)
    expect(store.inCart('notInCart')).toEqual(false)
  })
})

describe('getItem', () => {
  it('should not get non existing items from cart', () => {
    store.addItem(item)
    expect(store.getItem('notInCart')).toBeUndefined()
  })
})

describe('reconcile', () => {
  type CartWithMessages = Cart<CartItem> & { messages?: { text: string }[] }

  const keepMessages: Reconcile<CartWithMessages> = (fromIDB, current) => ({
    ...fromIDB,
    messages: current.messages,
  })

  const createReconciledStore = (namespace: string) =>
    createCartStore<CartWithMessages>(initialCart, undefined, namespace, {
      reconcile: keepMessages,
    })

  it('drops persisted messages on hydration', async () => {
    const namespace = 'fs::cart::reconcile-hydrate'
    await set(namespace, {
      id: 'idb',
      items: [item],
      messages: [{ text: 'Freight type has changed' }],
    })

    const reconciled = createReconciledStore(namespace)

    await waitFor(() => expect(reconciled.read().id).toBe('idb'))
    expect(reconciled.read().items).toEqual([item])
    expect(reconciled.read().messages).toBeUndefined()
  })

  it('keeps the in-memory messages reference on focus sync', async () => {
    const namespace = 'fs::cart::reconcile-focus'
    await set(namespace, { id: 'idb', items: [] })

    const reconciled = createReconciledStore(namespace)
    await waitFor(() => expect(reconciled.read().id).toBe('idb'))

    const messages = [{ text: 'Freight type has changed' }]
    reconciled.set({ ...reconciled.read(), messages })

    // Another tab adds an item; IDB also holds a copy of the same messages.
    await set(namespace, {
      id: 'idb',
      items: [item],
      messages: [{ text: 'Freight type has changed' }],
    })
    window.dispatchEvent(new Event('focus'))

    await waitFor(() => expect(reconciled.read().items).toEqual([item]))
    expect(reconciled.read().messages).toBe(messages)
  })

  it('takes the messages a validation returns after a focus sync', async () => {
    const namespace = 'fs::cart::reconcile-validate'
    await set(namespace, { id: 'idb', items: [] })

    const validated = [{ text: 'Freight type has changed' }]
    const onValidate = async (cart: CartWithMessages) =>
      cart.items.length > 0 && cart.messages !== validated
        ? { ...cart, messages: validated }
        : null

    const reconciled = createCartStore<CartWithMessages>(
      initialCart,
      onValidate,
      namespace,
      { reconcile: keepMessages }
    )
    await waitFor(() => expect(reconciled.read().id).toBe('idb'))

    // Another tab adds an item; validating the synced cart returns a message.
    await set(namespace, { id: 'idb', items: [item] })
    window.dispatchEvent(new Event('focus'))

    await waitFor(() => expect(reconciled.read().messages).toBe(validated))
    expect(reconciled.read().items).toEqual([item])
  })
})

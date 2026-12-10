import { describe, expect, it } from 'vitest'
import type { Cart, CartItem } from '../../../src/sdk/cart'
import { reconcileCart } from '../../../src/sdk/cart/reconcileCart'

const item = { id: 'sku-1::seller-1', quantity: 1 } as CartItem

const freightMessage = {
  text: 'Freight type has changed',
  status: 'INFO',
} as NonNullable<Cart['messages']>[number]

describe('reconcileCart', () => {
  it('drops messages persisted in IDB on hydration', () => {
    const fromIDB: Cart = {
      id: 'order-1',
      items: [item],
      messages: [freightMessage],
      shouldSplitItem: true,
    }
    const current: Cart = { id: '', items: [], messages: [] }

    expect(reconcileCart(fromIDB, current)).toEqual({
      id: 'order-1',
      items: [item],
      messages: [],
      shouldSplitItem: true,
    })
  })

  it('keeps the in-memory messages reference so the toast effect does not re-run (focus sync)', () => {
    const messages = [freightMessage]
    const current: Cart = { id: 'order-1', items: [], messages }
    const fromIDB: Cart = {
      id: 'order-1',
      items: [item],
      messages: [{ ...freightMessage }],
    }

    const result = reconcileCart(fromIDB, current)

    expect(result.items).toEqual([item])
    expect(result.messages).toBe(messages)
  })

  it('adopts an empty list from IDB, so messages cleared in another tab clear here too', () => {
    const current: Cart = {
      id: 'order-1',
      items: [item],
      messages: [freightMessage],
    }
    const fromIDB: Cart = { id: 'order-1', items: [item], messages: [] }

    expect(reconcileCart(fromIDB, current).messages).toEqual([])
  })
})

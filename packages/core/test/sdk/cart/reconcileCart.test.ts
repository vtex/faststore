import { describe, expect, it } from 'vitest'
import type { Cart, CartItem } from '../../../src/sdk/cart'
import { reconcileCart } from '../../../src/sdk/cart/reconcileCart'

const item = { id: 'sku-1::seller-1', quantity: 1 } as CartItem

const freightMessage = {
  text: 'Freight type has changed',
  status: 'INFO',
} as NonNullable<Cart['messages']>[number]

describe('reconcileCart', () => {
  it('drops messages persisted in IDB when memory has none (hydration)', () => {
    const fromIDB: Cart = {
      id: 'order-1',
      items: [item],
      messages: [freightMessage],
      shouldSplitItem: true,
    }
    const current: Cart = { id: '', items: [] }

    expect(reconcileCart(fromIDB, current)).toEqual({
      id: 'order-1',
      items: [item],
      messages: undefined,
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

  it('does not throw when the store has no value yet', () => {
    const fromIDB: Cart = { id: 'order-1', items: [item] }

    expect(reconcileCart(fromIDB, undefined)).toEqual({
      id: 'order-1',
      items: [item],
      messages: undefined,
    })
  })

  it('passes a nullish IDB payload through unchanged', () => {
    const current: Cart = { id: '', items: [] }

    expect(reconcileCart(null as unknown as Cart, current)).toBeNull()
    expect(
      reconcileCart(undefined as unknown as Cart, undefined)
    ).toBeUndefined()
  })
})

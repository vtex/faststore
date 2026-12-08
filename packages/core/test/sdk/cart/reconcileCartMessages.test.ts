import { describe, expect, it } from 'vitest'
import type { Cart, CartItem } from '../../../src/sdk/cart'
import { reconcileCartMessages } from '../../../src/sdk/cart/reconcileCartMessages'

const item = { id: 'sku-1::seller-1', quantity: 1 } as CartItem

const freightMessage = {
  text: 'Freight type has changed',
  status: 'INFO',
} as NonNullable<Cart['messages']>[number]

describe('reconcileCartMessages', () => {
  it('drops messages persisted in IDB when memory has none (hydration)', () => {
    const fromIDB: Cart = {
      id: 'order-1',
      items: [item],
      messages: [freightMessage],
      shouldSplitItem: true,
    }
    const current: Cart = { id: '', items: [] }

    expect(reconcileCartMessages(fromIDB, current)).toEqual({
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

    const result = reconcileCartMessages(fromIDB, current)

    expect(result.items).toEqual([item])
    expect(result.messages).toBe(messages)
  })

  it('does not throw when the store has no value yet', () => {
    const fromIDB: Cart = { id: 'order-1', items: [item] }

    expect(reconcileCartMessages(fromIDB, undefined)).toEqual({
      id: 'order-1',
      items: [item],
      messages: undefined,
    })
  })

  it('passes a nullish IDB payload through unchanged', () => {
    const current: Cart = { id: '', items: [] }

    expect(reconcileCartMessages(null as unknown as Cart, current)).toBeNull()
    expect(
      reconcileCartMessages(undefined as unknown as Cart, undefined)
    ).toBeUndefined()
  })
})

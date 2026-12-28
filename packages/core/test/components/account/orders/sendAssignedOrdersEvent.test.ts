import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWithin } from '../../../../src/components/account/orders/ListOrders/sendAssignedOrdersEvent'

describe('settleWithin', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('resolves when the promise resolves first', async () => {
    const settled = vi.fn()

    void settleWithin(Promise.resolve(), 300).then(settled)
    await vi.advanceTimersByTimeAsync(0)

    expect(settled).toHaveBeenCalledTimes(1)
  })

  it('resolves when the promise rejects', async () => {
    const settled = vi.fn()

    void settleWithin(Promise.reject(new Error('chunk failed')), 300).then(
      settled
    )
    await vi.advanceTimersByTimeAsync(0)

    expect(settled).toHaveBeenCalledTimes(1)
  })

  it('resolves after the timeout when the promise never settles', async () => {
    const settled = vi.fn()

    void settleWithin(new Promise(() => {}), 300).then(settled)
    await vi.advanceTimersByTimeAsync(299)
    expect(settled).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toHaveBeenCalledTimes(1)
  })
})

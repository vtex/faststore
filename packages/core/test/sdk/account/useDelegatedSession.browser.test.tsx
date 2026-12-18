/**
 * @vitest-environment jsdom
 */

import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockReload = vi.hoisted(() => vi.fn())
const mockClearPersistedSessionState = vi.hoisted(() => vi.fn())
const mockStartDelegatedSession = vi.hoisted(() => vi.fn())
const mockReturnFromDelegatedSession = vi.hoisted(() => vi.fn())

vi.mock('src/sdk/account/clearPersistedSessionState', () => ({
  clearPersistedSessionState: mockClearPersistedSessionState,
}))

vi.mock('src/sdk/account/startDelegatedSession', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../../src/sdk/account/startDelegatedSession')
    >()

  return {
    ...actual,
    startDelegatedSession: mockStartDelegatedSession,
  }
})

vi.mock('src/sdk/account/returnFromDelegatedSession', () => ({
  returnFromDelegatedSession: mockReturnFromDelegatedSession,
}))

import { DelegatedSessionError } from '../../../src/sdk/account/startDelegatedSession'
import { useDelegatedSession } from '../../../src/sdk/account/useDelegatedSession'

describe('useDelegatedSession', () => {
  beforeEach(() => {
    mockClearPersistedSessionState.mockResolvedValue(undefined)
    mockStartDelegatedSession.mockResolvedValue(true)
    mockReturnFromDelegatedSession.mockResolvedValue(true)
    mockReload.mockReset()
    Object.defineProperty(globalThis.window, 'location', {
      configurable: true,
      value: { ...globalThis.window.location, reload: mockReload },
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
  })

  it('keeps loading true and reloads after a successful exchange', async () => {
    const { result } = renderHook(() => useDelegatedSession())

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.startSession({
        originalUserId: 'original-1',
        delegationId: 'delegation-1',
      })
    })

    expect(ok).toBe(true)
    expect(mockClearPersistedSessionState).toHaveBeenCalledTimes(1)
    expect(mockReload).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(true)
    expect(result.current.error).toBeNull()
  })

  it('still reloads when clearing the persisted state fails', async () => {
    mockClearPersistedSessionState.mockRejectedValueOnce(new Error('blocked'))
    const { result } = renderHook(() => useDelegatedSession())

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.returnToDelegate()
    })

    expect(ok).toBe(true)
    expect(mockReload).toHaveBeenCalledTimes(1)
  })

  it('surfaces the error, resets loading and does not reload on failure', async () => {
    mockStartDelegatedSession.mockRejectedValueOnce(
      new DelegatedSessionError('exchange failed')
    )
    const { result } = renderHook(() => useDelegatedSession())

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.startSession({
        originalUserId: 'original-1',
        delegationId: 'delegation-1',
      })
    })

    expect(ok).toBe(false)
    expect(mockClearPersistedSessionState).not.toHaveBeenCalled()
    expect(mockReload).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
    expect(result.current.error?.message).toBe('exchange failed')
  })

  it('normalizes a non-Error failure with the fallback message', async () => {
    mockReturnFromDelegatedSession.mockRejectedValueOnce('unexpected')
    const { result } = renderHook(() => useDelegatedSession())

    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.returnToDelegate()
    })

    expect(ok).toBe(false)
    expect(result.current.error?.message).toBe(
      'Failed to return from the delegated session'
    )
  })
})

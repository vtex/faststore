/**
 * @vitest-environment jsdom
 */

import { renderHook, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { SWRConfig } from 'swr'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mockRequest = vi.hoisted(() => vi.fn())

vi.mock('@generated', () => ({
  gql: (source: string) => ({
    __meta__: {
      operationName: source.includes('ListDelegateCandidatesQuery')
        ? 'ListDelegateCandidatesQuery'
        : 'OtherOperation',
      operationHash: 'hash',
    },
  }),
}))
vi.mock('src/sdk/graphql/request', () => ({ request: mockRequest }))
vi.mock('src/utils/cookieCacheBusting', () => ({
  getClientCacheBustingValue: () => null,
}))

import { useDelegateCandidates } from '../../../src/sdk/account/useDelegations'

// SWR's cache is global; isolate it so a test never reads another one's result.
const isolatedCache = ({ children }: { children: ReactNode }) =>
  createElement(SWRConfig, { value: { provider: () => new Map() } }, children)

describe('useDelegateCandidates', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('is loading until the candidates answer', async () => {
    let resolveRequest: (value: unknown) => void = () => {}
    mockRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      })
    )

    const { result } = renderHook(() => useDelegateCandidates(true), {
      wrapper: isolatedCache,
    })

    expect(result.current.loading).toBe(true)
    expect(result.current.candidates).toEqual([])

    resolveRequest({
      listDelegateCandidates: [
        { userId: 'user-2', username: 'cparker', email: 'c@acme.com' },
      ],
    })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBeNull()
    expect(result.current.candidates).toEqual([
      { userId: 'user-2', username: 'cparker', email: 'c@acme.com' },
    ])
  })

  it('surfaces a failed request instead of staying loading', async () => {
    mockRequest.mockRejectedValue(new Error('identity down'))

    const { result } = renderHook(() => useDelegateCandidates(true), {
      wrapper: isolatedCache,
    })

    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.loading).toBe(false)
    expect(result.current.candidates).toEqual([])
  })
})

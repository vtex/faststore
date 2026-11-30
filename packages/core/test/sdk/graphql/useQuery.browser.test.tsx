/**
 * @vitest-environment jsdom
 */

import React, { Suspense } from 'react'
import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }))

vi.mock('src/sdk/graphql/request', () => ({ request: requestMock }))

import { useQuery } from 'src/sdk/graphql/useQuery'

class Boundary extends React.Component<
  { children: React.ReactNode },
  { caught: boolean }
> {
  public state = { caught: false }

  public static getDerivedStateFromError() {
    return { caught: true }
  }

  public render() {
    return this.state.caught ? (
      <div data-testid="caught" />
    ) : (
      this.props.children
    )
  }
}

// The gallery pages (`usePageProductsQuery`) and the shelves and tiles
// (`useProductsQuery`) query with `fallbackData: null` and `suspense: true`.
// With a fallback, SWR neither suspends nor throws the error: the component
// keeps rendering `null` data (its skeleton) while SWR retries.
describe('useQuery with the gallery and shelf options', () => {
  it('keeps null data on error and loads after a successful retry, without throwing', async () => {
    requestMock
      .mockRejectedValueOnce({ status: 500, message: 'upstream failure' })
      .mockResolvedValue({ products: ['p1'] })

    const renders: unknown[] = []

    function Page() {
      const { data } = useQuery<{ products: string[] } | null>(
        { __meta__: { operationName: 'GalleryOptionsRetryTest' } },
        { page: 1 },
        { fallbackData: null, suspense: true, errorRetryInterval: 10 }
      )
      renders.push(data)
      return <div data-testid="page">{data ? 'loaded' : 'skeleton'}</div>
    }

    await act(async () => {
      render(
        <Boundary>
          <Suspense fallback={<div data-testid="suspended" />}>
            <Page />
          </Suspense>
        </Boundary>
      )
    })

    expect(renders[0]).toBeNull()

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200))
    })

    expect(requestMock.mock.calls.length).toBeGreaterThanOrEqual(2)
    expect(screen.getByTestId('page').textContent).toBe('loaded')
    expect(screen.queryByTestId('caught')).toBeNull()
    expect(screen.queryByTestId('suspended')).toBeNull()
  })
})

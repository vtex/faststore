/**
 * @vitest-environment jsdom
 */

import React, { Suspense } from 'react'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }))

vi.mock('src/sdk/graphql/request', () => ({ request: requestMock }))

import GalleryPageErrorBoundary from 'src/components/ui/ProductGallery/GalleryPageErrorBoundary'
import { useQuery } from 'src/sdk/graphql/useQuery'

const fallback = <div data-testid="skeleton" />

let shouldThrow = true
// `request` throws the first GraphQL error, a plain object.
const graphqlError = { status: 500, message: 'upstream failure' }

function FlakyPage() {
  if (shouldThrow) throw graphqlError
  return <div data-testid="products" />
}

describe('GalleryPageErrorBoundary', () => {
  let consoleError: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    shouldThrow = true
    requestMock.mockReset()
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleError.mockRestore()
  })

  it('renders the page when nothing fails', () => {
    shouldThrow = false
    render(
      <GalleryPageErrorBoundary page={0} resetKey="a" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    expect(screen.getByTestId('products')).toBeTruthy()
  })

  it('keeps the skeleton and logs when the page throws', () => {
    render(
      <GalleryPageErrorBoundary page={2} resetKey="a" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    expect(screen.getByTestId('skeleton')).toBeTruthy()
    expect(
      consoleError.mock.calls.some(([message]) =>
        String(message).includes(
          'Error while loading product gallery page 2 with:\nupstream failure'
        )
      )
    ).toBe(true)
  })

  it('stays on the skeleton while the search does not change', () => {
    const { rerender } = render(
      <GalleryPageErrorBoundary page={0} resetKey="a" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    shouldThrow = false
    rerender(
      <GalleryPageErrorBoundary page={0} resetKey="a" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    expect(screen.getByTestId('skeleton')).toBeTruthy()
  })

  it('tries the page again when the search changes', () => {
    const { rerender } = render(
      <GalleryPageErrorBoundary page={0} resetKey="a" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    shouldThrow = false
    rerender(
      <GalleryPageErrorBoundary page={0} resetKey="b" fallback={fallback}>
        <FlakyPage />
      </GalleryPageErrorBoundary>
    )

    expect(screen.getByTestId('products')).toBeTruthy()
  })

  it('catches a failed suspense query instead of letting it reach the section', async () => {
    requestMock.mockRejectedValue(graphqlError)

    function QueryPage() {
      useQuery(
        { __meta__: { operationName: 'GalleryPageErrorBoundaryTest' } },
        { page: 0 },
        { suspense: true, shouldRetryOnError: false }
      )
      return <div data-testid="products" />
    }

    await act(async () => {
      render(
        <GalleryPageErrorBoundary page={0} resetKey="a" fallback={fallback}>
          <Suspense fallback={<div data-testid="loading" />}>
            <QueryPage />
          </Suspense>
        </GalleryPageErrorBoundary>
      )
    })

    expect(await screen.findByTestId('skeleton')).toBeTruthy()
    expect(requestMock).toHaveBeenCalledTimes(1)
  })
})

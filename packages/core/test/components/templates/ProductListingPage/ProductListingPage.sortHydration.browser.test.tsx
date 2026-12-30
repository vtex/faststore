import { SearchProvider, useSearch } from '@faststore/sdk'
import { act } from '@testing-library/react'
import React, { startTransition } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const router = vi.hoisted(() => ({
  asPath: '/office',
  isReady: true,
  locale: undefined as string | undefined,
}))

vi.mock('next/router', () => ({ useRouter: () => router }))

import Sort from 'src/components/search/Sort'
import { useSearchParams } from 'src/components/templates/ProductListingPage/ProductListingPage'

const collection = {
  meta: { selectedFacets: [{ key: 'category-1', value: 'office' }] },
} as never

let renderedSort: string | undefined

function SortProbe() {
  renderedSort = useSearch().state.sort
  return null
}

function Page() {
  const searchParams = useSearchParams({ collection, sort: 'score_desc' })

  return (
    <SearchProvider itemsPerPage={12} {...searchParams}>
      <Sort />
      <SortProbe />
    </SearchProvider>
  )
}

describe('static PLP opened with a sort in the URL', () => {
  beforeEach(() => {
    router.asPath = '/office'
    router.isReady = true
  })

  it('shows the sort from the URL once the router is ready', async () => {
    // A static PLP is rendered without the query string.
    const html = renderToString(<Page />)

    // In the browser, Next exposes the query in `asPath` before the router is
    // ready, and marks the router ready right after hydration.
    router.asPath = '/office?sort=price_asc'
    router.isReady = false

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const recoverableErrors: unknown[] = []
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(container, <Page />, {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })

    const select = container.querySelector('select') as HTMLSelectElement
    // React does not patch a <select> value while hydrating: if the first
    // client render differs from the server HTML, the DOM keeps the server
    // value until the select's props change again.
    const afterHydration = { dom: select.value, rendered: renderedSort }

    router.isReady = true
    await act(async () => {
      startTransition(() => root?.render(<Page />))
    })
    consoleError.mockRestore()

    const afterReady = { dom: select.value, rendered: renderedSort }

    act(() => root?.unmount())
    container.remove()

    expect(recoverableErrors).toEqual([])
    // The <select> must show the sort React rendered at every step.
    expect(afterHydration.dom).toBe(afterHydration.rendered)
    expect(afterReady).toEqual({ dom: 'price_asc', rendered: 'price_asc' })
  })
})

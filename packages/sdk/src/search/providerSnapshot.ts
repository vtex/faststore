import { createContext } from 'react'

import type { State } from '../types'

/**
 * Search props received by the closest `SearchProvider`.
 *
 * The global search store is only updated after the provider mounts, and on
 * the server (and during hydration) zustand always reads the store's initial
 * state. Until the store has applied these props, `useSearch` reads them from
 * here, so the first render already uses the page's search state.
 */
export type ProviderSnapshot = {
  state: Partial<State>
  itemsPerPage?: number
  /** Whether the global store has already applied these props. */
  applied: { current: boolean }
}

export const ProviderSnapshotContext = createContext<ProviderSnapshot | null>(
  null
)

export const getProviderKey = (state: Partial<State>, itemsPerPage?: number) =>
  JSON.stringify({
    term: state.term,
    sort: state.sort,
    selectedFacets: state.selectedFacets,
    page: state.page,
    base: state.base,
    passThrough: state.passThrough?.toString(),
    itemsPerPage,
  })

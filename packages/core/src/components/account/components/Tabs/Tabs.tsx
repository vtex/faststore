import type { KeyboardEvent, ReactNode } from 'react'
import { useRef } from 'react'

import { Badge as UIBadge } from '@faststore/ui'

export type TabsItem = {
  /** DOM id of the tab, so the panel can point back at it with `aria-labelledby`. */
  id: string
  label: string
  /** Count shown next to the label when greater than zero. It is part of the tab's accessible name. */
  badge?: number
  /** DOM id of the tabpanel this tab controls. */
  panelId: string
}

/**
 * How keyboard focus relates to selection (WAI-ARIA tabs pattern):
 * - `automatic`: arrow keys, Home and End move focus and select the tab.
 * - `manual`: those keys only move focus; Enter or Space selects the focused
 *   tab. Use it when selecting a tab is costly, e.g. it navigates to a new page.
 */
export type TabsActivation = 'automatic' | 'manual'

export type TabsProps = {
  items: TabsItem[]
  selectedId: string
  onSelect: (id: string) => void
  /** @default 'automatic' */
  activation?: TabsActivation
  /** Accessible name for the tablist, when the surrounding heading does not provide one. */
  'aria-label'?: string
  /** Content rendered after the tablist, on the same row (e.g. an info tooltip). */
  children?: ReactNode
}

// Keys that move focus between tabs, per the WAI-ARIA tabs pattern. With
// automatic activation the focused tab is selected too.
function getTargetIndex(key: string, current: number, count: number) {
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count
    case 'ArrowLeft':
      return (current - 1 + count) % count
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return null
  }
}

export default function Tabs({
  items,
  selectedId,
  onSelect,
  activation = 'automatic',
  'aria-label': ariaLabel,
  children,
}: Readonly<TabsProps>) {
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  // Roving tabIndex: only the selected tab is in the page's tab order. When
  // no item matches `selectedId`, the first one takes that place so the
  // tablist stays reachable by keyboard.
  const selectedIndex = items.findIndex((item) => item.id === selectedId)
  const focusableIndex = selectedIndex === -1 ? 0 : selectedIndex

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    // Leave modified keys to the browser (e.g. Ctrl+Home scrolls the page,
    // Alt+ArrowLeft goes back in history).
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return
    }

    const targetIndex = getTargetIndex(event.key, index, items.length)

    if (targetIndex === null) return

    event.preventDefault()

    const target = items[targetIndex]

    // In manual mode the button's native Enter/Space click selects the tab.
    if (activation === 'automatic' && target.id !== selectedId) {
      onSelect(target.id)
    }

    tabRefs.current.get(target.id)?.focus()
  }

  return (
    <div data-fs-account-tabs-row>
      <div data-fs-account-tabs role="tablist" aria-label={ariaLabel}>
        {items.map((item, index) => {
          const isSelected = item.id === selectedId
          const hasBadge = item.badge !== undefined && item.badge > 0

          return (
            <button
              key={item.id}
              ref={(element) => {
                if (element) {
                  tabRefs.current.set(item.id, element)
                } else {
                  tabRefs.current.delete(item.id)
                }
              }}
              id={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={item.panelId}
              tabIndex={index === focusableIndex ? 0 : -1}
              data-fs-account-tabs-tab
              data-fs-account-tabs-tab-active={isSelected}
              onClick={() => onSelect(item.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {/* The label sits in its own element so it can truncate while
                  the badge next to it keeps its full width. */}
              <span data-fs-account-tabs-label>{item.label}</span>
              {hasBadge && (
                <UIBadge
                  data-fs-account-tabs-badge
                  testId="fs-account-tabs-badge"
                  size="small"
                  variant="neutral"
                >
                  {item.badge}
                </UIBadge>
              )}
            </button>
          )
        })}
      </div>
      {children}
    </div>
  )
}

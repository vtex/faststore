import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resolve } from 'node:path'
import { useState } from 'react'
import { compile } from 'sass'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import Tabs from 'src/components/account/components/Tabs'
import type {
  TabsActivation,
  TabsItem,
} from 'src/components/account/components/Tabs'

afterEach(cleanup)

const PANEL_ID = 'fs-test-panel'

const ITEMS: TabsItem[] = [
  { id: 'tab-all', label: 'All orders', panelId: PANEL_ID },
  { id: 'tab-mine', label: 'Assigned to me', badge: 3, panelId: PANEL_ID },
  { id: 'tab-other', label: 'Other', panelId: PANEL_ID },
]

// Keeps the selection in state, the way a consumer would, so keyboard moves
// update aria-selected and tabIndex like they do on a real page.
function ControlledTabs({
  items = ITEMS,
  initialId = items[0].id,
  onSelect,
  activation,
}: {
  items?: TabsItem[]
  initialId?: string
  onSelect?: (id: string) => void
  activation?: TabsActivation
}) {
  const [selectedId, setSelectedId] = useState(initialId)

  return (
    <>
      <Tabs
        items={items}
        selectedId={selectedId}
        activation={activation}
        onSelect={(id) => {
          onSelect?.(id)
          setSelectedId(id)
        }}
      />
      <div role="tabpanel" id={PANEL_ID} aria-labelledby={selectedId}>
        Panel
      </div>
    </>
  )
}

describe('Tabs', () => {
  it('renders a tablist with one tab per item, pointing at its panel', () => {
    render(<ControlledTabs />)

    expect(screen.getByRole('tablist')).toBeInTheDocument()

    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    tabs.forEach((tab, index) => {
      expect(tab).toHaveAttribute('id', ITEMS[index].id)
      expect(tab).toHaveAttribute('aria-controls', PANEL_ID)
    })
  })

  it('marks only the selected tab as selected and focusable (roving tabIndex)', () => {
    render(<ControlledTabs initialId="tab-mine" />)

    const [all, mine, other] = screen.getAllByRole('tab')

    expect(mine).toHaveAttribute('aria-selected', 'true')
    expect(mine).toHaveAttribute('tabindex', '0')
    expect(all).toHaveAttribute('aria-selected', 'false')
    expect(all).toHaveAttribute('tabindex', '-1')
    expect(other).toHaveAttribute('aria-selected', 'false')
    expect(other).toHaveAttribute('tabindex', '-1')
  })

  it('keeps the first tab focusable when no item matches selectedId', () => {
    render(<Tabs items={ITEMS} selectedId="missing" onSelect={vi.fn()} />)

    const [all, mine] = screen.getAllByRole('tab')

    expect(all).toHaveAttribute('tabindex', '0')
    expect(mine).toHaveAttribute('tabindex', '-1')
  })

  it('selects a tab on click', () => {
    const onSelect = vi.fn()
    render(<ControlledTabs onSelect={onSelect} />)

    const mine = screen.getByRole('tab', { name: /Assigned to me/ })
    fireEvent.click(mine)

    expect(onSelect).toHaveBeenCalledWith('tab-mine')
    expect(mine).toHaveAttribute('aria-selected', 'true')
    expect(mine).toHaveAttribute('tabindex', '0')
  })

  it('moves focus and selection with ArrowRight and ArrowLeft, wrapping at the ends', () => {
    render(<ControlledTabs />)

    const [all, mine, other] = screen.getAllByRole('tab')
    all.focus()

    fireEvent.keyDown(all, { key: 'ArrowRight' })
    expect(mine).toHaveFocus()
    expect(mine).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(mine, { key: 'ArrowRight' })
    expect(other).toHaveFocus()

    fireEvent.keyDown(other, { key: 'ArrowRight' })
    expect(all).toHaveFocus()
    expect(all).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(all, { key: 'ArrowLeft' })
    expect(other).toHaveFocus()
    expect(other).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(other, { key: 'ArrowLeft' })
    expect(mine).toHaveFocus()
  })

  it('moves to the first tab on Home and the last on End', () => {
    render(<ControlledTabs initialId="tab-mine" />)

    const [all, mine, other] = screen.getAllByRole('tab')
    mine.focus()

    fireEvent.keyDown(mine, { key: 'End' })
    expect(other).toHaveFocus()
    expect(other).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(other, { key: 'Home' })
    expect(all).toHaveFocus()
    expect(all).toHaveAttribute('aria-selected', 'true')
  })

  it('ignores other keys', () => {
    const onSelect = vi.fn()
    render(<ControlledTabs onSelect={onSelect} />)

    const [all] = screen.getAllByRole('tab')
    all.focus()
    fireEvent.keyDown(all, { key: 'ArrowDown' })
    fireEvent.keyDown(all, { key: 'a' })

    expect(onSelect).not.toHaveBeenCalled()
    expect(all).toHaveFocus()
  })

  it('leaves keys with a modifier to the browser', () => {
    const onSelect = vi.fn()
    render(<ControlledTabs initialId="tab-mine" onSelect={onSelect} />)

    const mine = screen.getByRole('tab', { name: /Assigned to me/ })
    mine.focus()

    for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) {
      for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
        // fireEvent returns false when the handler called preventDefault.
        const notPrevented = fireEvent.keyDown(mine, { key, [modifier]: true })
        expect(notPrevented).toBe(true)
      }
    }

    expect(onSelect).not.toHaveBeenCalled()
    expect(mine).toHaveFocus()
    expect(mine).toHaveAttribute('aria-selected', 'true')
  })

  it('does not reselect the current tab when a key lands on it', () => {
    const onSelect = vi.fn()
    render(
      <Tabs items={[ITEMS[0]]} selectedId={ITEMS[0].id} onSelect={onSelect} />
    )

    const tab = screen.getByRole('tab')
    tab.focus()
    fireEvent.keyDown(tab, { key: 'ArrowRight' })
    fireEvent.keyDown(tab, { key: 'End' })

    expect(onSelect).not.toHaveBeenCalled()
    expect(tab).toHaveFocus()
  })

  it('shows the badge as part of the tab accessible name', () => {
    render(<ControlledTabs />)

    const mine = screen.getByRole('tab', { name: 'Assigned to me 3' })

    expect(mine).toBeInTheDocument()
    expect(screen.getByTestId('fs-account-tabs-badge')).toHaveTextContent('3')
    expect(screen.getByRole('tab', { name: 'All orders' })).toBeInTheDocument()
  })

  it('hides the badge when the count is zero', () => {
    render(
      <Tabs
        items={[{ ...ITEMS[1], badge: 0 }]}
        selectedId={ITEMS[1].id}
        onSelect={vi.fn()}
      />
    )

    expect(
      screen.queryByTestId('fs-account-tabs-badge')
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Assigned to me' })
    ).toBeInTheDocument()
  })

  it('renders content passed as children after the tablist', () => {
    render(
      <Tabs items={ITEMS} selectedId={ITEMS[0].id} onSelect={vi.fn()}>
        <span>Extra info</span>
      </Tabs>
    )

    const extra = screen.getByText('Extra info')
    expect(screen.getByRole('tablist')).not.toContainElement(extra)
  })

  describe('at a narrow width with a long label', () => {
    const LONG_LABEL =
      'Assigned to me and waiting for an approval decision from my team'
    const NARROW_ITEMS: TabsItem[] = [
      { id: 'tab-all', label: 'All orders', panelId: PANEL_ID },
      { id: 'tab-mine', label: LONG_LABEL, badge: 12, panelId: PANEL_ID },
    ]

    // jsdom has no layout engine, so it cannot measure truncation. The test
    // loads the component's real stylesheet and checks the cascade that makes
    // truncation safe: tabs and label can shrink, the label clips with an
    // ellipsis, and the badge never shrinks.
    function renderNarrow() {
      const css = compile(
        resolve(
          __dirname,
          '../../../src/components/account/components/Tabs/styles.scss'
        )
      ).css
      const style = document.createElement('style')
      style.textContent = css
      document.head.appendChild(style)

      const result = render(
        <div style={{ width: '240px' }}>
          <ControlledTabs items={NARROW_ITEMS} />
        </div>
      )

      return { ...result, style }
    }

    it('keeps both tabs reachable by keyboard', () => {
      const { style } = renderNarrow()

      const [all, mine] = screen.getAllByRole('tab')
      all.focus()
      fireEvent.keyDown(all, { key: 'End' })
      expect(mine).toHaveFocus()
      fireEvent.keyDown(mine, { key: 'Home' })
      expect(all).toHaveFocus()

      style.remove()
    })

    it('truncates the label but keeps the badge visible and in the accessible name', () => {
      const { style } = renderNarrow()

      const mine = screen.getByRole('tab', { name: `${LONG_LABEL} 12` })
      const label = mine.querySelector('[data-fs-account-tabs-label]')
      const badge = screen.getByTestId('fs-account-tabs-badge')

      expect(label).toHaveTextContent(LONG_LABEL)
      // The badge is a sibling of the label, so clipping the label never
      // clips the count.
      expect(label).not.toContainElement(badge)
      expect(badge.parentElement).toBe(mine)

      const tablist = screen.getByRole('tablist')
      expect(getComputedStyle(tablist).minWidth).toBe('0')
      expect(getComputedStyle(mine).minWidth).toBe('0')
      expect(getComputedStyle(mine).flexShrink).toBe('1')

      const labelStyle = getComputedStyle(label as Element)
      expect(labelStyle.overflow).toBe('hidden')
      expect(labelStyle.textOverflow).toBe('ellipsis')
      expect(labelStyle.whiteSpace).toBe('nowrap')
      expect(labelStyle.minWidth).toBe('0')

      expect(getComputedStyle(badge).flexShrink).toBe('0')

      style.remove()
    })
  })

  // The base reset sets `outline: none` on every button, so the stylesheet
  // must bring back a visible focus ring for keyboard users.
  it('styles a visible focus ring for keyboard focus', () => {
    const { css } = compile(
      resolve(
        __dirname,
        '../../../src/components/account/components/Tabs/styles.scss'
      )
    )
    const style = document.createElement('style')
    style.textContent = css
    document.head.appendChild(style)

    const focusRule = Array.from(style.sheet?.cssRules ?? []).find(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        rule.selectorText === '[data-fs-account-tabs-tab]:focus-visible'
    )

    style.remove()

    expect(focusRule).toBeDefined()
    expect(focusRule?.style.getPropertyValue('outline')).toBe(
      '3px solid var(--fs-color-focus-ring)'
    )
  })

  describe('with manual activation', () => {
    it('moves focus with the arrow keys, Home and End without selecting', () => {
      const onSelect = vi.fn()
      render(<ControlledTabs activation="manual" onSelect={onSelect} />)

      const [all, mine, other] = screen.getAllByRole('tab')
      all.focus()

      fireEvent.keyDown(all, { key: 'ArrowRight' })
      expect(mine).toHaveFocus()

      fireEvent.keyDown(mine, { key: 'End' })
      expect(other).toHaveFocus()

      fireEvent.keyDown(other, { key: 'ArrowRight' })
      expect(all).toHaveFocus()

      fireEvent.keyDown(all, { key: 'ArrowLeft' })
      expect(other).toHaveFocus()

      fireEvent.keyDown(other, { key: 'Home' })
      expect(all).toHaveFocus()

      expect(onSelect).not.toHaveBeenCalled()
      expect(all).toHaveAttribute('aria-selected', 'true')
      expect(all).toHaveAttribute('tabindex', '0')
      expect(mine).toHaveAttribute('aria-selected', 'false')
      expect(other).toHaveAttribute('aria-selected', 'false')
    })

    // A tab is a native button, so Enter and Space reach `onSelect` through
    // the button's click. userEvent runs that browser default; fireEvent
    // would not.
    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('selects the focused tab on %s', async (_, keys) => {
      const user = userEvent.setup()
      const onSelect = vi.fn()
      render(<ControlledTabs activation="manual" onSelect={onSelect} />)

      const [all, mine] = screen.getAllByRole('tab')
      all.focus()
      fireEvent.keyDown(all, { key: 'ArrowRight' })
      expect(mine).toHaveFocus()

      await act(() => user.keyboard(keys))

      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith('tab-mine')
      expect(mine).toHaveAttribute('aria-selected', 'true')
      expect(mine).toHaveFocus()
    })

    it('still selects a tab on click', () => {
      const onSelect = vi.fn()
      render(<ControlledTabs activation="manual" onSelect={onSelect} />)

      fireEvent.click(screen.getByRole('tab', { name: /Assigned to me/ }))

      expect(onSelect).toHaveBeenCalledWith('tab-mine')
    })
  })

  it('selects on focus move by default (automatic activation)', () => {
    const onSelect = vi.fn()
    render(<Tabs items={ITEMS} selectedId="tab-all" onSelect={onSelect} />)

    const [all] = screen.getAllByRole('tab')
    all.focus()
    fireEvent.keyDown(all, { key: 'ArrowRight' })

    expect(onSelect).toHaveBeenCalledWith('tab-mine')
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<ControlledTabs />)

    const results = await axe(container)

    expect(results.violations).toEqual([])
  })
})

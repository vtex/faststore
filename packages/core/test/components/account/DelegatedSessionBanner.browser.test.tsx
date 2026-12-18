/**
 * @vitest-environment jsdom
 */

import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUseSession = vi.hoisted(() => vi.fn())
const mockReturnToDelegate = vi.hoisted(() => vi.fn())
const mockError = vi.hoisted(() => ({ value: null as Error | null }))

vi.mock('src/sdk/session', () => ({ useSession: mockUseSession }))
vi.mock('src/sdk/account/useDelegatedSession', () => ({
  useDelegatedSession: () => ({
    returnToDelegate: mockReturnToDelegate,
    loading: false,
    error: mockError.value,
  }),
}))

import { DelegatedSessionBanner } from '../../../src/components/account/DelegatedSessionBanner/DelegatedSessionBanner'

const impersonating = () =>
  mockUseSession.mockReturnValue({
    b2b: { actorId: 'd', actorIdentifier: 'dgreen', userName: 'M Chen' },
  })

describe('DelegatedSessionBanner', () => {
  beforeEach(() => {
    mockReturnToDelegate.mockReset()
    mockError.value = null
  })

  it('renders nothing in a regular session', () => {
    mockUseSession.mockReturnValue({ b2b: { actorId: null } })
    const { container } = render(<DelegatedSessionBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing without a b2b session', () => {
    mockUseSession.mockReturnValue({ b2b: null })
    const { container } = render(<DelegatedSessionBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it('names the Delegate and the Original Shopper', () => {
    mockUseSession.mockReturnValue({
      b2b: {
        actorId: 'delegate-1',
        actorIdentifier: 'dgreen',
        userName: 'M Chen',
        userEmail: 'mchen@stellar.com',
      },
    })
    render(<DelegatedSessionBanner />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'dgreen acting on behalf of M Chen'
    )
  })

  it('falls back to the actor id and the email', () => {
    mockUseSession.mockReturnValue({
      b2b: {
        actorId: 'delegate-1',
        actorIdentifier: null,
        userName: ' ',
        userEmail: 'mchen@stellar.com',
      },
    })
    render(<DelegatedSessionBanner />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'delegate-1 acting on behalf of mchen@stellar.com'
    )
  })

  it('returns the Delegate to their own session', async () => {
    impersonating()
    mockReturnToDelegate.mockResolvedValue(true)
    render(<DelegatedSessionBanner />)

    fireEvent.click(screen.getByRole('button', { name: 'Return' }))

    await waitFor(() => expect(mockReturnToDelegate).toHaveBeenCalledTimes(1))
  })

  it('shows an error when returning fails', () => {
    impersonating()
    mockError.value = new Error('Failed to return from the delegated session')
    render(<DelegatedSessionBanner />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      "Couldn't return to your session. Please try again."
    )
  })
})

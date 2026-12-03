/**
 * @vitest-environment jsdom
 */

import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUseSession = vi.hoisted(() => vi.fn())
const mockLabel = vi.hoisted(() => vi.fn())

vi.mock('@faststore/ui', async () => {
  const { forwardRef } = await import('react')

  return {
    Button: forwardRef<HTMLButtonElement, { children: React.ReactNode }>(
      ({ children }, ref) => (
        <button type="button" ref={ref}>
          {children}
        </button>
      )
    ),
    Icon: () => null,
  }
})
vi.mock('src/sdk/session', () => ({ useSession: mockUseSession }))
vi.mock('src/sdk/userLocation', () => ({
  useCheckRegionState: () => ({ openModal: vi.fn() }),
}))
vi.mock('src/sdk/userLocation/useApproximateLocationLabel', () => ({
  useApproximateLocationLabel: mockLabel,
}))

import RegionButton from '../../../src/components/region/RegionButton/RegionButton'

describe('RegionButton', () => {
  beforeEach(() => {
    mockLabel.mockReturnValue(null)
  })

  it('shows the approximate label and no postal code', () => {
    mockUseSession.mockReturnValue({ city: 'sao paulo', postalCode: null })
    mockLabel.mockReturnValue('Near Sao Paulo')
    render(<RegionButton icon="MapPin" label="Set location" />)

    expect(screen.getByRole('button').textContent).toBe('Near Sao Paulo')
  })

  it('shows the CMS set location label without an approximate label', () => {
    mockUseSession.mockReturnValue({ city: null, postalCode: null })
    render(<RegionButton icon="MapPin" label="Set location" />)

    expect(screen.getByRole('button').textContent).toBe('Set location')
  })

  it('shows city and postal code for a session with a postal code', () => {
    mockUseSession.mockReturnValue({ city: 'sao paulo', postalCode: '01310' })
    render(<RegionButton icon="MapPin" label="Set location" />)

    expect(screen.getByRole('button').textContent).toBe('Sao Paulo, 01310')
  })
})

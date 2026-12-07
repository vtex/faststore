import type { Session } from '@faststore/sdk'
import { describe, expect, it } from 'vitest'

import {
  toSessionInput,
  toSessionVariables,
} from '../../../src/sdk/session/toSessionInput'

const session: Session = {
  locale: 'en-US',
  currency: { code: 'USD', symbol: '$' },
  country: 'USA',
  channel: '{"salesChannel":"1","regionId":""}',
  deliveryMode: null,
  addressType: null,
  city: null,
  postalCode: '10001',
  geoCoordinates: null,
  person: null,
  b2b: null,
  marketingData: null,
  refreshAfter: null,
}

describe('toSessionInput', () => {
  it('drops the UI state useSession() adds, which IStoreSession rejects', () => {
    expect(
      toSessionInput({
        ...session,
        isValidating: false,
        isSessionReady: true,
        hasValidated: true,
      })
    ).toEqual(session)
  })

  it('strips the UI state from a session persisted with it', () => {
    const persisted = { ...session, hasValidated: true } as Session

    expect(toSessionInput(persisted)).toEqual(session)
  })

  it('keeps a clean session as is', () => {
    expect(toSessionInput(session)).toEqual(session)
  })
})

describe('toSessionVariables', () => {
  // A server without the field rejects it even when null, so a session
  // without a key sends what it sent before the field existed
  it('leaves locationKey out for a session persisted without it', () => {
    expect(toSessionVariables(session)).toStrictEqual(session)
  })

  it('leaves locationKey out when it is null', () => {
    expect(toSessionVariables({ ...session, locationKey: null })).toStrictEqual(
      session
    )
  })

  it('keeps the locationKey a session has', () => {
    expect(
      toSessionVariables({ ...session, locationKey: 'location-key' })
    ).toStrictEqual({ ...session, locationKey: 'location-key' })
  })

  it('drops the UI state, as toSessionInput does', () => {
    expect(
      toSessionVariables({
        ...session,
        isValidating: false,
        isSessionReady: true,
        hasValidated: true,
      })
    ).toStrictEqual(session)
  })
})

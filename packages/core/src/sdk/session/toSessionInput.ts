import type { Session } from '@faststore/sdk'
import type { IStoreSession } from '@generated/graphql'

/** UI-only state that `useSession()` returns next to the session fields. */
export const SESSION_UI_KEYS = [
  'isSessionReady',
  'isValidating',
  'hasValidated',
] as const

export type SessionUIKey = (typeof SESSION_UI_KEYS)[number]

type SessionUIState = Partial<Record<SessionUIKey, boolean>>

/**
 * Returns the session without the UI-only state, as `IStoreSession` expects.
 * GraphQL rejects unknown input fields, so a session that carries them (e.g.
 * built from `useSession()` or persisted that way) fails every validation.
 */
export function toSessionInput(session: Session & SessionUIState): Session {
  const input = { ...session }

  for (const key of SESSION_UI_KEYS) {
    delete input[key]
  }

  return input
}

/**
 * Returns the session as the `IStoreSession` mutation variable, without the
 * UI-only state. `locationKey` is sent only when the session has one: a server
 * without that input field rejects it even when null, and a session without a
 * key then sends what it sent before the field existed.
 */
export function toSessionVariables(
  session: Session & SessionUIState
): IStoreSession {
  const { locationKey, ...input } = toSessionInput(session)
  const rest: Omit<IStoreSession, 'locationKey'> = input

  if (locationKey == null) {
    // The GraphQL field is optional; the generated type lists it as required
    // only because types are generated with `avoidOptionals`
    return rest as IStoreSession
  }

  return { ...rest, locationKey }
}

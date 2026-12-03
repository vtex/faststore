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
 * Returns the session as the `IStoreSession` mutation variable: without the
 * UI-only state and with `locationKey` present, since the generated input type
 * lists every nullable field. A session persisted before `locationKey` existed
 * does not have it, so it is sent as `null`.
 */
export function toSessionVariables(
  session: Session & SessionUIState
): IStoreSession {
  const input = toSessionInput(session)

  return { ...input, locationKey: input.locationKey ?? null }
}

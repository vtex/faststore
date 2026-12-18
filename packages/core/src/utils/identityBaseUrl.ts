import storeConfig from 'discovery.config'

/**
 * Host suffix where VTEX Identity answers for each platform environment.
 * Stable stores keep answering on the `myvtex.com` alias; beta has no alias,
 * so it is addressed on `vtexcommercebeta.com.br` directly.
 */
const IDENTITY_HOST_BY_ENVIRONMENT: Record<string, string> = {
  vtexcommercestable: 'myvtex.com',
  vtexcommercebeta: 'vtexcommercebeta.com.br',
}

const DEFAULT_ENVIRONMENT = 'vtexcommercestable'

/** Base URL for server-side calls to VTEX Identity. */
export function getIdentityBaseUrl(account: string): string {
  const environment =
    (storeConfig.api.environment as string) || DEFAULT_ENVIRONMENT

  const host =
    IDENTITY_HOST_BY_ENVIRONMENT[environment] ??
    IDENTITY_HOST_BY_ENVIRONMENT[DEFAULT_ENVIRONMENT]

  return `https://${account}.${host}`
}

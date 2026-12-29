import { isHostAllowed } from './trustedForwardedHost'

/**
 * WebOps preview deployments are served under `<preview>.preview.vtex.app`.
 *
 * Only this subdomain is matched: `{account}.vtex.app` is a production default
 * domain and MUST NOT be treated as a preview.
 */
const PREVIEW_HOST_SUFFIXES = ['.preview.vtex.app']

/**
 * Returns `true` when the hostname is a WebOps preview host.
 *
 * The input MUST be a bare hostname (no port). Use `getRequestHostname` on
 * server-side request headers before calling this helper. Matching is
 * case-insensitive and a trailing dot (fully qualified name) is ignored.
 */
export function isPreviewHost(hostname: string | null | undefined): boolean {
  if (!hostname) return false
  return isHostAllowed(
    hostname.toLowerCase().replace(/\.$/, ''),
    PREVIEW_HOST_SUFFIXES
  )
}

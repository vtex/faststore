/**
 * Status a BFF route answers to the browser when the upstream refused the
 * call.
 *
 * The upstream status is relayed untouched so the caller sees what Identity
 * actually answered: a 404 (no such route) and a 500 (upstream fault) must not
 * collapse into the same code. Anything outside the HTTP error range is not a
 * refusal we can attribute, so it falls back to 502.
 */
export function relayUpstreamStatus(status: number): number {
  return status >= 400 && status <= 599 ? status : 502
}

import storeConfig from 'discovery.config'
import type { LocalesSettings } from '../../typings/locales'
import { getRequestHostname } from '../getRequestHostname'
import { isPreviewHost } from '../isPreviewHost'

/**
 * `URL.hostname` keeps the final dot of a fully qualified name, so
 * `store.com.` and `store.com` are compared without it.
 */
function stripTrailingDot(hostname: string): string {
  return hostname.replace(/\.$/, '')
}

function getLocalesSettings(): LocalesSettings {
  return storeConfig.localization as LocalesSettings
}

/**
 * A binding is valid if the hostname matches AND the locale code matches.
 * This works for both:
 * - Path-based bindings (e.g., "https://brandless.fast.store/pt-BR")
 * - Subdomain bindings (e.g., "https://canada.brandless.fast.store" for "fr-CA")
 *
 * @param hostname - The request hostname
 * @param localeCode - The locale code to check
 * @returns true if there's a valid binding for this hostname and locale, false otherwise
 */
function hasValidBindingForHostname(
  hostname: string,
  localeCode: string
): boolean {
  const localesSettings = getLocalesSettings()
  const localeData = localesSettings.locales[localeCode]

  if (!localeData?.bindings) {
    return false
  }

  return localeData.bindings.some((binding) => {
    if (!binding.url) return false

    try {
      const bindingUrl = new URL(binding.url)

      return stripTrailingDot(bindingUrl.hostname) === hostname
    } catch {
      return false
    }
  })
}

/**
 * Whether the hostname is the host of any locale binding. When it is, the
 * request is served on a store domain and the locale MUST be bound to it.
 */
function isBoundHostname(hostname: string): boolean {
  const { locales } = getLocalesSettings()

  return Object.keys(locales ?? {}).some((localeCode) =>
    hasValidBindingForHostname(hostname, localeCode)
  )
}

/**
 * Whether the locale is configured with at least one binding.
 */
function hasAnyBinding(localeCode: string): boolean {
  const localeData = getLocalesSettings().locales?.[localeCode]

  return (localeData?.bindings ?? []).some((binding) => !!binding.url)
}

/**
 * Validates if a locale has a valid binding for the hostname.
 *
 * WebOps preview hosts (`<preview>.preview.vtex.app`) never match a binding, so
 * on a preview any configured locale is accepted, as on localhost. Behind the
 * preview ingress the browser host arrives in `x-forwarded-host` instead of
 * `Host`, so the forwarded host is checked too. Both headers are client
 * controlled: when `Host` is a store domain (the host of any binding) the
 * request is not a preview and the forwarded host is ignored, so a forged
 * header cannot open a locale on a domain it is not bound to.
 *
 * @param hostname - The request `Host` header
 * @param locale - The locale code (e.g., "fr-CA")
 * @param forwardedHost - A single `x-forwarded-host` value, if any
 * @returns true if the locale/hostname combination is valid, false otherwise
 */
export function validateLocaleForHostname(
  hostname: string,
  locale: string,
  forwardedHost?: string
): boolean {
  // Skip validation when localization is disabled (consistent with bindingPaths.ts)
  if (!storeConfig.localization?.enabled) {
    return true
  }

  const requestHostname = getRequestHostname(hostname)
  const normalizedHostname =
    requestHostname && stripTrailingDot(requestHostname)

  if (!normalizedHostname) {
    return false
  }

  // For localhost, allow all locales (useful for development)
  if (
    normalizedHostname === 'localhost' ||
    normalizedHostname === '127.0.0.1'
  ) {
    return true
  }

  if (isBoundHostname(normalizedHostname)) {
    return hasValidBindingForHostname(normalizedHostname, locale)
  }

  const isPreview =
    isPreviewHost(normalizedHostname) ||
    isPreviewHost(getRequestHostname(forwardedHost))

  return isPreview && hasAnyBinding(locale)
}

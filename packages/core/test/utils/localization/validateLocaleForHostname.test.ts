import { beforeEach, describe, expect, it, vi } from 'vitest'
import { validateLocaleForHostname } from '../../../src/utils/localization/validateLocaleForHostname'

const localization = vi.hoisted(() => ({
  enabled: true,
  defaultLocale: 'en-US',
  locales: {
    'en-US': {
      code: 'en-US',
      bindings: [
        {
          currencyCode: 'USD',
          url: 'https://store.example.com',
          salesChannel: '1',
          isDefault: true,
        },
      ],
    },
    'pt-BR': {
      code: 'pt-BR',
      bindings: [
        {
          currencyCode: 'BRL',
          url: 'https://store.example.com/pt-BR',
          salesChannel: '2',
          isDefault: false,
        },
      ],
    },
    'fr-CA': {
      code: 'fr-CA',
      bindings: [
        {
          currencyCode: 'CAD',
          url: 'https://canada.store.example.com',
          salesChannel: '3',
          isDefault: false,
        },
      ],
    },
    'es-ES': {
      code: 'es-ES',
      bindings: [],
    },
  },
}))

vi.mock('../../../discovery.config.js', async () => {
  const original = await vi.importActual<{
    default?: Record<string, unknown>
  }>('../../../discovery.config.js')
  return {
    default: {
      ...(original.default ?? {}),
      localization,
    },
  }
})

const PREVIEW_HOST = 'sfj-a8c2b3e--store.preview.vtex.app'

describe('validateLocaleForHostname', () => {
  beforeEach(() => {
    localization.enabled = true
  })

  describe('bound host', () => {
    it('accepts a locale bound to the host', () => {
      expect(validateLocaleForHostname('store.example.com', 'en-US')).toBe(true)
      expect(validateLocaleForHostname('store.example.com', 'pt-BR')).toBe(true)
      expect(
        validateLocaleForHostname('canada.store.example.com', 'fr-CA')
      ).toBe(true)
    })

    it('ignores the port and letter case of the Host header', () => {
      expect(validateLocaleForHostname('Store.Example.com:443', 'en-US')).toBe(
        true
      )
    })

    it('ignores the trailing dot of a fully qualified Host', () => {
      expect(validateLocaleForHostname('store.example.com.', 'en-US')).toBe(
        true
      )
      expect(validateLocaleForHostname('store.example.com.', 'fr-CA')).toBe(
        false
      )
    })

    it('ignores a forged preview x-forwarded-host on a trailing-dot Host', () => {
      expect(
        validateLocaleForHostname('store.example.com.', 'fr-CA', PREVIEW_HOST)
      ).toBe(false)
    })

    it('rejects a locale bound to another host', () => {
      expect(validateLocaleForHostname('store.example.com', 'fr-CA')).toBe(
        false
      )
      expect(
        validateLocaleForHostname('canada.store.example.com', 'en-US')
      ).toBe(false)
    })

    it('ignores a forged preview x-forwarded-host', () => {
      expect(
        validateLocaleForHostname('store.example.com', 'fr-CA', PREVIEW_HOST)
      ).toBe(false)
    })
  })

  describe('unbound production host', () => {
    it('rejects every locale', () => {
      expect(validateLocaleForHostname('other-store.com', 'en-US')).toBe(false)
      expect(validateLocaleForHostname('other-store.com', 'pt-BR')).toBe(false)
    })

    it('rejects the production "{account}.vtex.app" domain', () => {
      expect(validateLocaleForHostname('store.vtex.app', 'en-US')).toBe(false)
    })

    it('rejects a forwarded host that is not a preview', () => {
      expect(
        validateLocaleForHostname('other-store.com', 'en-US', 'store.vtex.app')
      ).toBe(false)
    })

    it('rejects hosts that only contain the preview suffix', () => {
      expect(
        validateLocaleForHostname('preview.vtex.app.evil.com', 'en-US')
      ).toBe(false)
      expect(validateLocaleForHostname('evilpreview.vtex.app', 'en-US')).toBe(
        false
      )
    })
  })

  describe('WebOps preview host', () => {
    it('accepts any configured locale when Host is the preview host', () => {
      expect(validateLocaleForHostname(PREVIEW_HOST, 'en-US')).toBe(true)
      expect(validateLocaleForHostname(PREVIEW_HOST, 'pt-BR')).toBe(true)
      expect(validateLocaleForHostname(PREVIEW_HOST, 'fr-CA')).toBe(true)
    })

    it('accepts the preview host from x-forwarded-host', () => {
      expect(
        validateLocaleForHostname(
          'internal-service:3000',
          'en-US',
          PREVIEW_HOST
        )
      ).toBe(true)
    })

    it('is case-insensitive and ignores a trailing dot', () => {
      expect(
        validateLocaleForHostname(
          'SFJ-A8C2B3E--Store.Preview.VTEX.app.',
          'en-US'
        )
      ).toBe(true)
    })

    it('rejects a locale without bindings', () => {
      expect(validateLocaleForHostname(PREVIEW_HOST, 'es-ES')).toBe(false)
    })

    it('rejects an unknown locale', () => {
      expect(validateLocaleForHostname(PREVIEW_HOST, 'de-DE')).toBe(false)
    })
  })

  describe('localhost', () => {
    it.each(['localhost:3000', '127.0.0.1:3000', 'localhost'])(
      'accepts any locale on "%s"',
      (host) => {
        expect(validateLocaleForHostname(host, 'fr-CA')).toBe(true)
        expect(validateLocaleForHostname(host, 'de-DE')).toBe(true)
      }
    )
  })

  it('rejects an empty Host header', () => {
    expect(validateLocaleForHostname('', 'en-US', PREVIEW_HOST)).toBe(false)
  })

  it('accepts every host when localization is disabled', () => {
    localization.enabled = false

    expect(validateLocaleForHostname('other-store.com', 'en-US')).toBe(true)
  })
})

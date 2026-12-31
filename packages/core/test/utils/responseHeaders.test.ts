import { describe, expect, it } from 'vitest'
import {
  getCmsPreviewWarnings,
  getResponseHeaders,
  validateResponseHeaders,
} from '../../src/utils/responseHeaders'

const hsts = { key: 'Strict-Transport-Security', value: 'max-age=31536000' }

describe('getResponseHeaders', () => {
  it('returns no headers when the key is missing or empty', () => {
    expect(getResponseHeaders(undefined)).toEqual([])
    expect(getResponseHeaders(null)).toEqual([])
    expect(getResponseHeaders([])).toEqual([])
  })

  it('returns the entries in the Next.js format', () => {
    expect(
      getResponseHeaders([{ source: '/:path*', headers: [hsts] }])
    ).toEqual([{ source: '/:path*', headers: [hsts] }])
  })

  it('normalizes header names and trims values', () => {
    expect(
      getResponseHeaders([
        {
          source: '/:path*',
          headers: [
            { key: 'strict-transport-security', value: '  max-age=600 ' },
            {
              key: 'REFERRER-POLICY',
              value: 'strict-origin-when-cross-origin',
            },
          ],
        },
      ])
    ).toEqual([
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=600' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ])
  })

  it('accepts every allowed header', () => {
    expect(() =>
      getResponseHeaders([
        {
          source: '/:path*',
          headers: [
            {
              key: 'Strict-Transport-Security',
              value: 'max-age=31536000; includeSubDomains; preload',
            },
            {
              key: 'Content-Security-Policy',
              value: "frame-ancestors 'self' https://*.myvtex.com",
            },
            {
              key: 'Content-Security-Policy-Report-Only',
              value: "default-src 'self'",
            },
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'Referrer-Policy', value: 'no-referrer, strict-origin' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=()' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
          ],
        },
      ])
    ).not.toThrow()
  })

  it('throws one error listing every problem', () => {
    const run = () =>
      getResponseHeaders([
        {
          source: '/:path*',
          headers: [
            { key: 'Cache-Control', value: 'no-store' },
            { key: 'Strict-Transport-Security', value: 'includeSubDomains' },
          ],
        },
      ])

    expect(run).toThrow('[FastStore] Invalid "headers" in discovery.config')
    expect(run).toThrow(
      'headers[0].headers[0].key "Cache-Control" is not allowed'
    )
    expect(run).toThrow('must contain max-age=<seconds>')
  })
})

describe('validateResponseHeaders', () => {
  const single = (header: unknown) => [{ source: '/:path*', headers: [header] }]

  it('rejects a value that is not an array', () => {
    expect(validateResponseHeaders({ source: '/' })).toEqual([
      expect.stringContaining('headers must be an array'),
    ])
  })

  it('rejects entries without a valid source or headers', () => {
    expect(validateResponseHeaders(['x'])).toEqual([
      'headers[0] must be an object with source and headers',
    ])
    expect(
      validateResponseHeaders([{ source: 'path', headers: [hsts] }])
    ).toEqual([
      expect.stringContaining('headers[0].source must be a path pattern'),
    ])
    expect(validateResponseHeaders([{ source: '/' }])).toEqual([
      'headers[0].headers must be a non-empty array of { key, value }',
    ])
    expect(validateResponseHeaders([{ source: '/', headers: [] }])).toEqual([
      'headers[0].headers must be a non-empty array of { key, value }',
    ])
  })

  it('rejects Next.js options outside source and headers', () => {
    expect(
      validateResponseHeaders([
        { source: '/', headers: [hsts], has: [{ type: 'host', value: 'x' }] },
      ])
    ).toEqual([expect.stringContaining('headers[0].has is not supported')])
  })

  it('rejects headers outside the allowed list', () => {
    for (const key of ['Cache-Control', 'Set-Cookie', 'Content-Type', 'Vary']) {
      expect(validateResponseHeaders(single({ key, value: 'x' }))).toEqual([
        expect.stringContaining(`"${key}" is not allowed`),
      ])
    }
  })

  it('rejects malformed header objects and values', () => {
    expect(validateResponseHeaders(single('HSTS'))).toEqual([
      'headers[0].headers[0] must be an object with key and value',
    ])
    expect(validateResponseHeaders(single({ key: '', value: 'x' }))).toEqual([
      'headers[0].headers[0].key must be a non-empty string',
    ])
    expect(
      validateResponseHeaders(single({ key: 'X-Frame-Options', value: '' }))
    ).toEqual([
      'headers[0].headers[0].value of X-Frame-Options must be a non-empty string',
    ])
    expect(
      validateResponseHeaders(
        single({
          key: 'Permissions-Policy',
          value: 'camera=()\r\nSet-Cookie: a=b',
        })
      )
    ).toEqual([
      'headers[0].headers[0].value of Permissions-Policy must not contain line breaks',
    ])
    expect(
      validateResponseHeaders(single({ ...hsts, override: true }))
    ).toEqual([
      expect.stringContaining(
        'headers[0].headers[0].override is not supported'
      ),
    ])
  })

  it('rejects values with characters Node cannot send', () => {
    for (const value of [
      'frame-ancestors \u2018self\u2019',
      'camera=()\u0000',
      'max-age=300 \u00e9',
    ]) {
      expect(
        validateResponseHeaders(
          single({ key: 'Content-Security-Policy', value })
        )
      ).toEqual([expect.stringContaining('printable ASCII')])
    }
  })

  it('rejects a header repeated in the same entry', () => {
    expect(
      validateResponseHeaders([
        {
          source: '/',
          headers: [
            hsts,
            { key: 'strict-transport-security', value: 'max-age=1' },
          ],
        },
      ])
    ).toEqual([
      'headers[0].headers[1].key "Strict-Transport-Security" is repeated in headers[0]',
    ])
  })

  it('rejects an HSTS value with a repeated directive', () => {
    for (const value of [
      'max-age=31536000; max-age=31536000',
      'max-age=600; includeSubDomains; IncludeSubDomains',
    ]) {
      expect(
        validateResponseHeaders(
          single({ key: 'Strict-Transport-Security', value })
        )
      ).toEqual([expect.stringContaining('repeats the directive')])
    }
  })

  it('checks the values that have a fixed format', () => {
    expect(
      validateResponseHeaders(
        single({ key: 'X-Frame-Options', value: 'ALLOW-FROM https://a.com' })
      )
    ).toEqual([expect.stringContaining('must be DENY or SAMEORIGIN')])
    expect(
      validateResponseHeaders(
        single({ key: 'X-Content-Type-Options', value: 'yes' })
      )
    ).toEqual([expect.stringContaining('must be nosniff')])
    expect(
      validateResponseHeaders(
        single({ key: 'Referrer-Policy', value: 'origin, always' })
      )
    ).toEqual([expect.stringContaining('unknown policy "always"')])
    expect(
      validateResponseHeaders(
        single({ key: 'Strict-Transport-Security', value: 'max-age=abc' })
      )
    ).toEqual([expect.stringContaining('must contain max-age=<seconds>')])
  })
})

describe('getCmsPreviewWarnings', () => {
  const entry = (source: string, key: string, value: string) => [
    { source, headers: [{ key, value }] },
  ]

  it('does not warn for headers that do not affect framing', () => {
    expect(
      getCmsPreviewWarnings([{ source: '/:path*', headers: [hsts] }])
    ).toEqual([])
  })

  it('warns when X-Frame-Options applies to pages', () => {
    expect(
      getCmsPreviewWarnings(entry('/:path*', 'X-Frame-Options', 'DENY'))
    ).toEqual([expect.stringContaining('blocks the CMS preview')])
  })

  it("warns when frame-ancestors only allows 'self' or 'none'", () => {
    for (const value of [
      "frame-ancestors 'none'",
      "default-src 'self'; frame-ancestors 'self'",
      'frame-ancestors',
    ]) {
      expect(
        getCmsPreviewWarnings(
          entry('/:path*', 'Content-Security-Policy', value)
        )
      ).toEqual([expect.stringContaining('blocks the CMS preview')])
    }
  })

  it('does not warn when frame-ancestors allows another origin', () => {
    expect(
      getCmsPreviewWarnings(
        entry(
          '/:path*',
          'Content-Security-Policy',
          "frame-ancestors 'self' https://*.myvtex.com"
        )
      )
    ).toEqual([])
  })

  it('does not warn for a CSP without frame-ancestors or a report-only CSP', () => {
    expect(
      getCmsPreviewWarnings(
        entry('/:path*', 'Content-Security-Policy', "object-src 'none'")
      )
    ).toEqual([])
    expect(
      getCmsPreviewWarnings(
        entry(
          '/:path*',
          'Content-Security-Policy-Report-Only',
          "frame-ancestors 'none'"
        )
      )
    ).toEqual([])
  })

  it('does not warn for sources that only match assets or API routes', () => {
    expect(
      getCmsPreviewWarnings([
        ...entry('/_next/:path*', 'X-Frame-Options', 'DENY'),
        ...entry('/api/:path*', 'X-Frame-Options', 'DENY'),
      ])
    ).toEqual([])
  })
})

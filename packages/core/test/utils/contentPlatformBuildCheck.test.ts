import { describe, expect, it, vi } from 'vitest'
import {
  REQUIRED_CONTENT_TYPES,
  checkContentPlatformContent,
  getContentPlatformPair,
  isContentPlatformConfig,
} from '../../src/utils/contentPlatformBuildCheck'

type ListParams = { accountName: string; storeId: string; contentType: string }

const cpConfig = (project?: string, type = 'CP') => ({
  api: { storeId: 'storeaccount' },
  contentSource: { type, ...(project !== undefined && { project }) },
})

// Content published only in these account/project pairs.
const createClient = (
  published: Record<string, string[]>,
  fail: Record<string, Error> = {}
) => ({
  listEntries: vi.fn(
    async ({ accountName, storeId, contentType }: ListParams) => {
      if (fail[contentType]) throw fail[contentType]
      const types = published[`${accountName}/${storeId}`] ?? []
      return {
        entries: types.includes(contentType)
          ? [{ id: `${contentType}-1` }]
          : [],
      }
    }
  ),
})

describe('getContentPlatformPair', () => {
  it('uses api.storeId as the account and contentSource.project as the project', () => {
    expect(getContentPlatformPair(cpConfig('my-project'))).toEqual({
      accountName: 'storeaccount',
      storeId: 'my-project',
    })
  })

  it('falls back to the "faststore" project', () => {
    expect(getContentPlatformPair(cpConfig()).storeId).toBe('faststore')
  })
})

describe('isContentPlatformConfig', () => {
  it('matches the content source type case-insensitively', () => {
    expect(isContentPlatformConfig(cpConfig('p', 'CP'))).toBe(true)
    expect(isContentPlatformConfig(cpConfig('p', 'cp'))).toBe(true)
  })

  it('is false for the Headless CMS or a missing content source', () => {
    expect(isContentPlatformConfig(cpConfig('p', 'CMS'))).toBe(false)
    expect(isContentPlatformConfig({})).toBe(false)
    expect(isContentPlatformConfig(undefined)).toBe(false)
  })
})

describe('checkContentPlatformContent', () => {
  it('requires the five content types a store cannot render without', () => {
    expect(REQUIRED_CONTENT_TYPES).toEqual([
      'plp',
      'pdp',
      'home',
      'globalSections',
      'search',
    ])
  })

  it('reports nothing when every required content type has an entry', async () => {
    const client = createClient({
      'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES],
    })

    await expect(
      checkContentPlatformContent({ config: cpConfig('my-project'), client })
    ).resolves.toEqual({
      missing: [],
      failed: [],
      messages: [],
      info: [
        'Content Platform content check passed for account "storeaccount" (api.storeId) and project "my-project" (contentSource.project).',
      ],
    })
    // The five required types, plus the header and footer fallbacks.
    expect(client.listEntries).toHaveBeenCalledTimes(7)
    expect(client.listEntries).toHaveBeenCalledWith({
      accountName: 'storeaccount',
      storeId: 'my-project',
      contentType: 'home',
    })
  })

  it('names the account, the project and every type when the pair is empty', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient({}),
    })

    expect(result.missing).toEqual([...REQUIRED_CONTENT_TYPES])
    expect(result.info).toEqual([])
    expect(result.messages).toHaveLength(1)
    expect(result.messages[0]).toContain('account "storeaccount" (api.storeId)')
    expect(result.messages[0]).toContain(
      'project "my-project" (contentSource.project)'
    )
    expect(result.messages[0]).toContain(
      'Missing content types: plp, pdp, home, globalSections, search.'
    )
    expect(result.messages[0]).toContain('discovery.config.js')
  })

  it('names only the missing types when content is partially published', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient({
        'storeaccount/my-project': ['home', 'globalSections', 'search'],
      }),
    })

    expect(result.missing).toEqual(['plp', 'pdp'])
    expect(result.messages[0]).toContain('Missing content types: plp, pdp.')
  })

  it('reports the pair the runtime reads when only the project was changed', async () => {
    // Content lives in the old project of the deploy account and in the new
    // project of another account; the deploy reads the new project with the
    // old account, which is empty.
    const result = await checkContentPlatformContent({
      config: cpConfig('new-project'),
      client: createClient({
        'storeaccount/old-project': [...REQUIRED_CONTENT_TYPES],
        'otheraccount/new-project': [...REQUIRED_CONTENT_TYPES],
      }),
    })

    expect(result.missing).toEqual([...REQUIRED_CONTENT_TYPES])
    expect(result.messages[0]).toContain('account "storeaccount"')
    expect(result.messages[0]).toContain('project "new-project"')
  })

  it('reports Content Platform failures apart from missing content', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient(
        { 'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES] },
        {
          plp: new Error('Request failed with status 503: https://cp'),
          pdp: new Error('No response received from server: https://cp'),
        }
      ),
    })

    expect(result.missing).toEqual([])
    expect(result.failed.map(({ contentType }) => contentType)).toEqual([
      'plp',
      'pdp',
    ])
    expect(result.messages).toHaveLength(1)
    expect(result.messages[0]).toContain(
      'Could not check the Content Platform content'
    )
    expect(result.messages[0]).toContain('plp (Request failed with status 503')
    expect(result.messages[0]).toContain('pdp (No response received')
  })

  it('reads a 404 on the entries list as missing content', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient(
        { 'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES] },
        { plp: new Error('Request failed with status 404: https://cp') }
      ),
    })

    expect(result.missing).toEqual(['plp'])
    expect(result.failed).toEqual([])
    expect(result.messages[0]).toContain('Missing content types: plp.')
  })

  it('keeps other client errors apart from missing content', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient(
        { 'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES] },
        {
          plp: new Error('Request failed with status 403: https://cp'),
          pdp: new Error('Request failed with status 4040: https://cp'),
        }
      ),
    })

    expect(result.missing).toEqual([])
    expect(result.failed.map(({ contentType }) => contentType)).toEqual([
      'plp',
      'pdp',
    ])
    expect(result.info).toEqual([])
  })

  it('reports missing and failed types together', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient(
        { 'storeaccount/my-project': ['pdp', 'globalSections', 'search'] },
        { home: new Error('No response received from server: https://cp') }
      ),
    })

    expect(result.missing).toEqual(['plp'])
    expect(result.failed.map(({ contentType }) => contentType)).toEqual([
      'home',
    ])
    expect(result.messages).toHaveLength(2)
  })

  it('accepts the header or footer types in place of globalSections', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient({
        'storeaccount/my-project': [
          'plp',
          'pdp',
          'home',
          'search',
          'globalHeaderSections',
        ],
      }),
    })

    expect(result.missing).toEqual([])
    expect(result.failed).toEqual([])
  })

  it('cannot confirm globalSections is missing when a fallback request fails', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: createClient(
        { 'storeaccount/my-project': ['plp', 'pdp', 'home', 'search'] },
        {
          globalFooterSections: new Error(
            'Request failed with status 503: https://cp'
          ),
        }
      ),
    })

    expect(result.missing).toEqual([])
    expect(result.failed).toEqual([
      {
        contentType: 'globalSections',
        reason: 'Request failed with status 503: https://cp',
      },
    ])
  })

  it('stops waiting for the Content Platform after the timeout', async () => {
    const result = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client: { listEntries: vi.fn(() => new Promise(() => {})) },
      timeoutMs: 10,
    })

    expect(result.failed).toContainEqual({
      contentType: 'home',
      reason: 'timed out after 10ms',
    })
  })
})

import { describe, expect, it, vi } from 'vitest'
import {
  REQUIRED_CONTENT_TYPES,
  checkContentPlatformContent,
  getContentPlatformPair,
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

describe('checkContentPlatformContent', () => {
  it('does not warn when every required content type has an entry', async () => {
    const client = createClient({
      'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES],
    })

    await expect(
      checkContentPlatformContent({ config: cpConfig('my-project'), client })
    ).resolves.toBeUndefined()
    expect(client.listEntries).toHaveBeenCalledTimes(4)
    expect(client.listEntries).toHaveBeenCalledWith({
      accountName: 'storeaccount',
      storeId: 'my-project',
      contentType: 'home',
    })
  })

  it('warns with the account, the project and all four types when the pair is empty', async () => {
    const client = createClient({})

    const warning = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client,
    })

    expect(warning).toContain('account "storeaccount" (api.storeId)')
    expect(warning).toContain('project "my-project" (contentSource.project)')
    expect(warning).toContain(
      'Missing content types: plp, pdp, home, globalSections'
    )
    expect(warning).toContain('discovery.config.js')
  })

  it('names only the missing types when content is partially published', async () => {
    const client = createClient({
      'storeaccount/my-project': ['home', 'globalSections'],
    })

    const warning = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client,
    })

    expect(warning).toContain('Missing content types: plp, pdp.')
  })

  it('warns about the pair the runtime reads when only the project was changed', async () => {
    // Content lives in the old project of the deploy account and in the new
    // project of another account; the deploy reads the new project with the
    // old account, which is empty.
    const client = createClient({
      'storeaccount/old-project': [...REQUIRED_CONTENT_TYPES],
      'otheraccount/new-project': [...REQUIRED_CONTENT_TYPES],
    })

    const warning = await checkContentPlatformContent({
      config: cpConfig('new-project'),
      client,
    })

    expect(warning).toContain('account "storeaccount"')
    expect(warning).toContain('project "new-project"')
    expect(warning).toContain(
      'Missing content types: plp, pdp, home, globalSections'
    )
  })

  it('only warns when the Content Platform fails', async () => {
    const client = createClient(
      { 'storeaccount/my-project': [...REQUIRED_CONTENT_TYPES] },
      {
        plp: new Error('Request failed with status 503: https://cp'),
        pdp: new Error('No response received from server: https://cp'),
      }
    )

    const warning = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client,
    })

    expect(warning).toContain('Could not check the Content Platform content')
    expect(warning).toContain('plp (Request failed with status 503')
    expect(warning).toContain('pdp (No response received')
    expect(warning).not.toContain('Missing content types')
  })

  it('stops waiting for the Content Platform after the timeout', async () => {
    const client = {
      listEntries: vi.fn(() => new Promise(() => {})),
    }

    const warning = await checkContentPlatformContent({
      config: cpConfig('my-project'),
      client,
      timeoutMs: 10,
    })

    expect(warning).toContain('home (timed out after 10ms)')
  })

  it('matches the content source type case-insensitively', async () => {
    const client = createClient({})

    await expect(
      checkContentPlatformContent({ config: cpConfig('p', 'cp'), client })
    ).resolves.toContain('Missing content types')
  })

  it('does not query anything for stores that are not on the Content Platform', async () => {
    const client = createClient({})

    await expect(
      checkContentPlatformContent({ config: cpConfig('p', 'CMS'), client })
    ).resolves.toBeUndefined()
    expect(client.listEntries).not.toHaveBeenCalled()
  })
})

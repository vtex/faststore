import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const LOAD_CLIENT_CP = path.join(__dirname, '../../src/utils/loadClientCP.js')

// Plain Node, as `next build` loads next.config.js. Vitest's own `require`
// resolves workspace packages differently, and pnpm's NODE_PATH would expose
// hoisted packages the store could not see.
const loadInNode = (fromDir: string, loader = LOAD_CLIENT_CP) =>
  execFileSync(
    process.execPath,
    [
      '-e',
      `const { loadClientCP } = require(${JSON.stringify(loader)})
      const ClientCP = loadClientCP(${JSON.stringify(fromDir)})
      process.stdout.write(ClientCP.fromCore ? 'core' : typeof ClientCP.prototype.listEntries)`,
    ],
    { env: { ...process.env, NODE_PATH: '' }, encoding: 'utf8' }
  )

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

const writePackage = (dir: string, name: string, main: string) => {
  write(path.join(dir, 'package.json'), JSON.stringify({ name, main }))
  write(path.join(dir, main), 'module.exports = {}\n')
}

describe('loadClientCP', () => {
  let root: string

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  // A store's `.faststore`, with @vtex/client-cp installed only under core.
  // Like the CLI's copy, its package.json is renamed and has no `exports`.
  const storeTree = () => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cp-')))
    const tmpDir = path.join(root, '.faststore')
    write(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'dot-faststore' })
    )
    fs.mkdirSync(path.join(tmpDir, 'src', 'utils'), { recursive: true })
    fs.copyFileSync(
      LOAD_CLIENT_CP,
      path.join(tmpDir, 'src', 'utils', 'loadClientCP.js')
    )

    const coreDir = path.join(root, 'node_modules', '@faststore', 'core')
    writePackage(coreDir, '@faststore/core', 'index.js')

    const clientDir = path.join(coreDir, 'node_modules', '@vtex', 'client-cp')
    writePackage(clientDir, '@vtex/client-cp', 'index.js')
    write(
      path.join(clientDir, 'index.js'),
      'exports.default = class ClientCP { static fromCore = true }\n'
    )

    return tmpDir
  }

  it('loads the client that core resolves, not one the store resolves', () => {
    const tmpDir = storeTree()

    expect(() =>
      execFileSync(
        process.execPath,
        [
          '-e',
          `require.resolve('@vtex/client-cp', { paths: [${JSON.stringify(tmpDir)}] })`,
        ],
        { env: { ...process.env, NODE_PATH: '' }, stdio: 'ignore' }
      )
    ).toThrow()
    expect(
      loadInNode(tmpDir, path.join(tmpDir, 'src', 'utils', 'loadClientCP.js'))
    ).toBe('core')
  })

  it('loads the client from the directory itself inside core', () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cp-'))

    expect(loadInNode(path.join(__dirname, '..', '..'))).toBe('function')
  })
})

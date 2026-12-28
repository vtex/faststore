import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { commands } from './index'

// The CLI uses oclif's `explicit` command strategy: only the classes in the
// `commands` object exported from `src/index.ts` exist at runtime. A file in
// `src/commands/` missing from that object is unreachable (`faststore <name>`
// reports "not a faststore command"), so keep the folder and the registry in
// sync. Classes are compared by identity because some are registered under a
// different name than their file (`start.ts` is `serve`).
describe('command registry', () => {
  const commandsDir = path.join(__dirname, 'commands')
  const commandFiles = fs
    .readdirSync(commandsDir)
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .sort()

  const registered = new Set<unknown>(Object.values(commands))

  it.each(commandFiles)('registers the command in %s', async (file) => {
    const { default: command } = await import(path.join(commandsDir, file))

    expect(registered.has(command)).toBe(true)
  })

  it('registers exactly one entry per command file', () => {
    expect(Object.keys(commands)).toHaveLength(commandFiles.length)
    expect(registered.size).toBe(commandFiles.length)
  })
})

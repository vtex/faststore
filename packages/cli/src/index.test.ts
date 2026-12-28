import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The CLI uses oclif's `explicit` command strategy: only the commands exported
// from `src/index.ts` exist at runtime. A file in `src/commands/` that is not
// imported there is unreachable (`faststore <name>` reports "not a faststore
// command"), so keep the folder and the registry in sync.
describe('command registry', () => {
  const srcDir = __dirname
  const commandsDir = path.join(srcDir, 'commands')

  it('imports every command file in src/commands from src/index.ts', () => {
    const commandFiles = fs
      .readdirSync(commandsDir)
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .map((file) => path.basename(file, '.ts'))
      .sort()

    const indexSource = fs.readFileSync(path.join(srcDir, 'index.ts'), 'utf8')
    const importedCommands = [
      ...indexSource.matchAll(/from '\.\/commands\/([\w-]+)'/g),
    ]
      .map((match) => match[1])
      .sort()

    expect(importedCommands).toEqual(commandFiles)
  })
})

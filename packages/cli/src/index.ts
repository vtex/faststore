export { run } from '@oclif/core'

import { default as Build } from './commands/build'
import { default as CmsSync } from './commands/cms-sync'
import { default as Create } from './commands/create'
import { default as Dev } from './commands/dev'
import { default as Generate } from './commands/generate'
import { default as Prepare } from './commands/prepare'
import { default as Serve } from './commands/start'
import { default as Test } from './commands/test'
import { default as GenerateTypes } from './commands/generate-types'
import { default as CacheGraphql } from './commands/cache-graphql'
import { default as GenerateI18n } from './commands/generate-i18n'
import { default as CheckCpContent } from './commands/check-cp-content'

export const commands = {
  create: Create,
  prepare: Prepare,
  dev: Dev,
  build: Build,
  serve: Serve,
  'cms-sync': CmsSync,
  test: Test,
  generate: Generate,
  'generate-types': GenerateTypes,
  'cache-graphql': CacheGraphql,
  'generate-i18n': GenerateI18n,
  'check-cp-content': CheckCpContent,
}

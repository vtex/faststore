import fs from 'node:fs'
import path from 'node:path'

export const getBasePath = (basePath?: string) => {
  if (basePath) {
    return path.resolve(basePath)
  }

  return process.cwd()
}

const tmpFolderName = '.faststore'

/** Where `generate` writes the merged project: `.faststore` in the cwd. */
export const getTmpDir = () => path.join(process.cwd(), tmpFolderName)

/**
 * The same search as withBasePath's coreDir, over the same directories, but it
 * returns null at the filesystem root instead of looking forever.
 */
export const findCoreDir = (basepath: string): string | null => {
  let dir = path.join(path.resolve(process.cwd()), basepath)

  for (;;) {
    const coreDir = path.join(dir, 'node_modules', '@faststore', 'core')
    if (fs.existsSync(coreDir)) return coreDir

    const parent = path.dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

export const withBasePath = (basepath: string) => {
  // The basepath is where the discovery code is. It's either . or the path configured on faststore.json
  const getRoot = () => basepath

  /*
   * This will loop from the basepath until the process.cwd() looking for node_modules/@faststore/core
   *
   * If it reaches process.cwd() (or /, as a safeguard), without finding it, it will throw an exception
   */
  const getCorePackagePath = () => {
    const packageFromNodeModules = path.join(
      'node_modules',
      '@faststore',
      'core'
    )
    const resolvedCwd = path.resolve(process.cwd())

    const parents: string[] = []

    let attemptedPath
    do {
      attemptedPath = path.join(
        resolvedCwd,
        basepath,
        ...parents,
        packageFromNodeModules
      )

      if (fs.existsSync(attemptedPath)) {
        return attemptedPath
      }

      parents.push('..')
    } while (
      path.resolve(attemptedPath) !== resolvedCwd ||
      path.resolve(attemptedPath) !== '/'
    )

    throw `Could not find @node_modules on ${basepath} or any of its parents until ${attemptedPath}`
  }

  const customizationsDir = getRoot()
  const tmpDir = getTmpDir()
  const userSrcDir = path.join(customizationsDir, 'src')
  const getPackagePath = (...packagePath: string[]) =>
    path.join(customizationsDir, 'node_modules', ...packagePath)

  return {
    getRoot,
    getPackagePath,
    userDir: customizationsDir,
    userSrcDir,
    userThemesFileDir: path.join(userSrcDir, 'themes'),
    userCMSDir: path.join(customizationsDir, 'cms', 'faststore'),
    userLegacyStoreConfigFile: path.join(
      customizationsDir,
      'faststore.config.js'
    ),
    userStoreConfigFile: path.join(customizationsDir, 'discovery.config.js'),

    tmpSeoConfig: path.join(tmpDir, 'next-seo.config.ts'),
    tmpFolderName,
    tmpDir,
    tmpCustomizationsSrcDir: path.join(tmpDir, 'src', 'customizations', 'src'),
    tmpThemesCustomizationsFile: path.join(
      tmpDir,
      'src',
      'customizations',
      'src',
      'themes',
      'index.scss'
    ),
    tmpThemesPluginsFile: path.join(tmpDir, 'src', 'plugins', 'index.scss'),
    tmpCMSDir: (projectName = 'faststore') =>
      path.join(tmpDir, 'cms', projectName),
    tmpCMSWebhookUrlsFile: path.join(tmpDir, 'cms-webhook-urls.json'),
    tmpPagesDir: path.join(tmpDir, 'src', 'pages'),
    tmpApiDir: path.join(tmpDir, 'src', 'pages', 'api'),
    tmpPluginsDir: path.join(tmpDir, 'src', 'plugins'),
    tmpStoreConfigFile: path.join(
      tmpDir,
      'src',
      'customizations',
      'discovery.config.js'
    ),

    coreDir: getCorePackagePath(),
    coreCMSDir: path.join(getCorePackagePath(), 'cms', 'faststore'),
  }
}

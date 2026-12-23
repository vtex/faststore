#!/usr/bin/env node

/**
 * Generates the fallback CEP table used when `<prefix>-000` is not recognized
 * by Checkout. Candidate CEPs come from a Brazilian CEP CSV (the `cep` column,
 * eight digits, with or without punctuation). The raw dataset is not committed.
 *
 * Example candidate source (MIT License):
 *   https://github.com/polvoazul/CEPS-Brasil/releases/download/2026-02/ceps-20260227.csv.zip
 *
 * Usage:
 *   node scripts/generate-inferred-location-fallback.mjs \
 *     --csv /path/to/ceps-20260227.csv \
 *     --checkout-base-url https://<account>.vtexcommercestable.com.br \
 *     --out src/platforms/vtex/utils/inferredLocationFallbacks.generated.ts \
 *     --concurrency 8
 */

import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'

const DEFAULTS = {
  out: 'src/platforms/vtex/utils/inferredLocationFallbacks.generated.ts',
  concurrency: 8,
  timeoutMs: 8000,
  retries: 3,
}

function parseArgs(argv) {
  const args = {}

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]

    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: ${arg}`)
    }

    const key = arg.slice(2)
    const value = argv[i + 1]

    if (value === undefined || value.startsWith('--')) {
      throw new Error(`Missing value for --${key}`)
    }

    args[key] = value
    i += 1
  }

  return args
}

function numberArg(value, fallback) {
  if (value === undefined) return fallback

  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid positive number: ${value}`)
  }

  return parsed
}

function normalizeCep(value) {
  const digits = String(value ?? '').replace(/\D/g, '')

  return digits.length === 8 ? digits : null
}

async function readCandidates(csvPath) {
  const candidates = new Map()
  const lines = createInterface({
    crlfDelay: Number.POSITIVE_INFINITY,
    input: createReadStream(csvPath, { encoding: 'utf8' }),
  })

  let rows = 0
  let first = true

  for await (const line of lines) {
    if (first) {
      first = false

      if (line.toLowerCase().includes('cep')) continue
    }

    rows += 1
    const comma = line.indexOf(',')
    const raw = (comma === -1 ? line : line.slice(0, comma)).replace(
      /^"|"$/g,
      ''
    )
    const cep = normalizeCep(raw)

    if (!cep) continue

    const prefix = cep.slice(0, 5)
    const suffix = cep.slice(5)
    let suffixes = candidates.get(prefix)

    if (!suffixes) {
      suffixes = new Set()
      candidates.set(prefix, suffixes)
    }

    suffixes.add(suffix)
  }

  return { candidates, rows }
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms))
}

async function fetchCity(baseUrl, postalCode, timeoutMs, retries) {
  const url = `${baseUrl.replace(/\/+$/, '')}/api/checkout/pub/postal-code/BRA/${encodeURIComponent(postalCode)}`
  let lastError

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetch(url, {
        headers: {
          accept: 'application/json',
          'user-agent': 'faststore-inferred-location-fallback-generator/1.0',
        },
        signal: controller.signal,
      })

      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`HTTP ${response.status}`)
      } else if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${postalCode}`)
      } else {
        const body = await response.json()
        const city = typeof body?.city === 'string' ? body.city.trim() : ''

        return { recognized: city !== '', city }
      }
    } catch (error) {
      lastError = error

      if (error instanceof Error && error.message.startsWith('HTTP 4')) {
        throw error
      }
    } finally {
      clearTimeout(timer)
    }

    if (attempt < retries) {
      await sleep(500 * 2 ** attempt + Math.floor(Math.random() * 250))
    }
  }

  throw lastError ?? new Error(`Failed to check ${postalCode}`)
}

async function loadCheckpoint(path) {
  if (!path) return {}

  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error?.code === 'ENOENT') return {}
    throw error
  }
}

async function saveCheckpoint(path, checkpoint) {
  if (!path) return

  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.tmp`
  await writeFile(temporary, JSON.stringify(checkpoint), 'utf8')
  await rename(temporary, path)
}

function encodePrefix(prefix) {
  return Number.parseInt(prefix, 10).toString(36).padStart(4, '0')
}

function renderOutput(entries, primaryPrefixes) {
  const lines = [...entries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([prefix, suffix]) => `${prefix}${suffix}`)
  const primaryLines =
    primaryPrefixes
      .slice()
      .sort((a, b) => Number(a) - Number(b))
      .map(encodePrefix)
      .join('')
      .match(/.{1,800}/g) ?? []

  return [
    '// AUTO-GENERATED. Do not edit by hand.',
    '// Candidate source: polvoazul/CEPS-Brasil release 2026-02 (MIT License).',
    '// Candidate CEPs were validated against Checkout; only prefixes whose',
    '// <prefix>-000 lookup is not recognized are recorded in the fallback table.',
    '// Run: pnpm generate:inferred-location-fallback -- --csv <ceps.csv> --checkout-base-url <url>',
    `export const INFERRED_LOCATION_FALLBACKS = \`${lines.join('\n')}\``,
    '',
    '// Prefixes whose <prefix>-000 lookup is recognized by Checkout, encoded as',
    '// four base-36 characters per prefix, sorted by numeric prefix.',
    `export const INFERRED_LOCATION_PRIMARY_PREFIXES = \`${primaryLines.join('\n')}\``,
    '',
  ].join('\n')
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!args.csv || !args['checkout-base-url']) {
    throw new Error(
      'Usage: node scripts/generate-inferred-location-fallback.mjs --csv <ceps.csv> --checkout-base-url <url> [--out <file>] [--concurrency 8] [--checkpoint <file>] [--limit <n>]'
    )
  }

  const outPath = resolve(args.out ?? DEFAULTS.out)
  const concurrency = Math.floor(
    numberArg(args.concurrency, DEFAULTS.concurrency)
  )
  const timeoutMs = Math.floor(numberArg(args.timeout, DEFAULTS.timeoutMs))
  const retries = Math.floor(numberArg(args.retries, DEFAULTS.retries))
  const limit = args.limit
    ? Math.floor(numberArg(args.limit, 0))
    : Number.POSITIVE_INFINITY
  const checkpointPath = args.checkpoint ? resolve(args.checkpoint) : undefined

  console.log(`Reading CEP candidates from ${resolve(args.csv)}...`)

  const { candidates, rows } = await readCandidates(resolve(args.csv))
  const prefixes = [...candidates.keys()].sort().slice(0, limit)
  const checkpoint = await loadCheckpoint(checkpointPath)
  const pending = prefixes.filter((prefix) => !checkpoint[prefix])
  const total = prefixes.length

  console.log(
    `Rows: ${rows}; prefixes: ${prefixes.length} (${pending.length} pending); concurrency: ${concurrency}`
  )

  let completed = 0

  const processPrefix = async (prefix) => {
    const suffixes = candidates.get(prefix)
    const ordered = [...suffixes].sort((a, b) => {
      if (a === '000') return -1
      if (b === '000') return 1
      return a.localeCompare(b)
    })

    const primary = await fetchCity(
      args['checkout-base-url'],
      `${prefix}-000`,
      timeoutMs,
      retries
    )

    let fallback = null

    if (!primary.recognized) {
      for (const suffix of ordered) {
        if (suffix === '000') continue

        const candidate = await fetchCity(
          args['checkout-base-url'],
          `${prefix}-${suffix}`,
          timeoutMs,
          retries
        )

        if (candidate.recognized) {
          fallback = suffix
          break
        }
      }
    }

    return {
      primaryRecognized: primary.recognized,
      fallback,
    }
  }

  let cursor = 0

  const worker = async () => {
    while (cursor < pending.length) {
      const index = cursor
      cursor += 1
      const prefix = pending[index]
      const result = await processPrefix(prefix)
      checkpoint[prefix] = result
      completed += 1

      if (completed % 100 === 0 || completed === pending.length) {
        await saveCheckpoint(checkpointPath, checkpoint)
        console.log(`Progress: ${completed}/${pending.length}`)
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, pending.length) }, () =>
      worker()
    )
  )

  await saveCheckpoint(checkpointPath, checkpoint)

  const entries = new Map()
  const primaryPrefixes = []
  let primaryRecognized = 0
  let fallbackFound = 0
  let noFallback = 0

  for (const prefix of prefixes) {
    const result = checkpoint[prefix]

    if (!result) continue

    if (result.primaryRecognized) {
      primaryRecognized += 1
      primaryPrefixes.push(prefix)
    } else if (result.fallback) {
      fallbackFound += 1
      entries.set(prefix, result.fallback)
    } else {
      noFallback += 1
    }
  }

  await mkdir(dirname(outPath), { recursive: true })
  await writeFile(outPath, renderOutput(entries, primaryPrefixes), 'utf8')

  console.log(
    `Done: primary recognized=${primaryRecognized}; fallback found=${fallbackFound}; no fallback=${noFallback}; entries written=${entries.size} -> ${outPath}`
  )
  console.log(`Total with primary: ${total}; pending checked: ${completed}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

/**
 * Fails CI when a built asset grows past its gzipped budget in
 * bundle-budget.json. Run after `vite build`. Needs no store credentials,
 * so it guards size regressions until Lighthouse CI can run.
 *
 * Every JS and CSS file in the Vite manifest must match a rule: a new kind
 * of chunk needs a deliberate budget, not a free pass.
 *
 * File sizes alone miss a chunk that is small but imports a huge one, so it
 * also follows the manifest's static imports: `pages` caps the total
 * JavaScript a kind of page downloads, and `isolated` lists heavy modules
 * nothing else may import statically.
 */
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

/** Turns a simple glob (only `*`) into an anchored RegExp. */
export function globToRegExp(pattern) {
  const escaped = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${escaped}$`)
}

/** Every built JS/CSS file name the manifest references. */
export function filesFromManifest(manifest) {
  const files = new Set()
  for (const entry of Object.values(manifest)) {
    files.add(entry.file)
    for (const css of entry.css ?? []) files.add(css)
  }
  return [...files].filter((file) => /\.(js|css)$/.test(file)).sort()
}

/**
 * @param {{ file: string, bytes: number }[]} sizes gzipped sizes
 * @param {{ pattern: string, maxKb: number }[]} budgets
 */
export function checkBudgets(sizes, budgets) {
  const rules = budgets.map((rule) => ({
    ...rule,
    regex: globToRegExp(rule.pattern)
  }))

  return sizes.map(({ file, bytes }) => {
    const rule = rules.find((r) => r.regex.test(file))
    if (!rule) return { file, bytes, rule: null, ok: false }
    return { file, bytes, rule, ok: bytes <= rule.maxKb * 1024 }
  })
}

/**
 * The manifest keys downloaded with `keys`: themselves and everything they
 * import statically. Dynamic imports load on demand, so they don't count.
 */
export function staticGraph(manifest, keys) {
  const seen = new Set()
  const queue = [...keys]
  while (queue.length > 0) {
    const key = queue.pop()
    if (seen.has(key)) continue
    seen.add(key)
    queue.push(...(manifest[key]?.imports ?? []))
  }
  return seen
}

/**
 * Total JavaScript each page downloads, against its limit. `missing` holds
 * entries the manifest doesn't have, such as a renamed island: the total
 * would be wrong without them, so they fail the page.
 *
 * @param {object} manifest
 * @param {Map<string, number>} bytesByFile gzipped sizes
 * @param {{ name: string, entries: string[], maxKb: number }[]} pages
 */
export function checkPages(manifest, bytesByFile, pages) {
  return pages.map(({ name, entries, maxKb }) => {
    const missing = entries.filter((key) => !manifest[key])
    const files = new Set(
      [...staticGraph(manifest, entries)]
        .map((key) => manifest[key]?.file)
        .filter((file) => file?.endsWith('.js'))
    )
    const bytes = [...files].reduce(
      (total, file) => total + (bytesByFile.get(file) ?? 0),
      0
    )
    const ok = missing.length === 0 && bytes <= maxKb * 1024
    return { name, bytes, maxKb, missing, ok }
  })
}

/**
 * Modules that import an isolated one statically, directly or through other
 * chunks. Isolated modules may import each other.
 *
 * @returns {{ from: string, to: string }[]}
 */
export function findIsolationLeaks(manifest, isolated) {
  return Object.keys(manifest)
    .filter((key) => !isolated.includes(key))
    .flatMap((from) => {
      const graph = staticGraph(manifest, [from])
      return isolated.filter((to) => graph.has(to)).map((to) => ({ from, to }))
    })
}

const kb = (bytes) => (bytes / 1024).toFixed(1)

function main() {
  const manifest = JSON.parse(
    readFileSync('assets/.vite/manifest.json', 'utf8')
  )
  const { budgets, pages, isolated } = JSON.parse(
    readFileSync('bundle-budget.json', 'utf8')
  )

  const sizes = filesFromManifest(manifest).map((file) => ({
    file,
    bytes: gzipSync(readFileSync(`assets/${file}`), { level: 9 }).length
  }))

  const results = checkBudgets(sizes, budgets)
  const width = Math.max(...results.map((r) => r.file.length))

  for (const { file, bytes, rule, ok } of results) {
    const limit = rule ? `${rule.maxKb} KB` : 'no rule'
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} ${file.padEnd(width)} ${kb(bytes).padStart(6)} KB / ${limit}`
    )
  }

  console.log('\nTotal JavaScript per page:')
  const bytesByFile = new Map(sizes.map(({ file, bytes }) => [file, bytes]))
  const pageResults = checkPages(manifest, bytesByFile, pages)
  for (const { name, bytes, maxKb, missing, ok } of pageResults) {
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(width)} ${kb(bytes).padStart(6)} KB / ${maxKb} KB`
    )
    for (const key of missing) console.log(`     not in the build: ${key}`)
  }

  const errors = []
  const overBudget = results.filter((r) => !r.ok).length
  if (overBudget > 0) {
    errors.push(
      `${overBudget} asset(s) over budget or without a rule in bundle-budget.json.`
    )
  }
  const badPages = pageResults.filter((r) => !r.ok).length
  if (badPages > 0) {
    errors.push(
      `${badPages} page(s) over their total, or listing an entry that isn't in the build.`
    )
  }
  for (const { from, to } of findIsolationLeaks(manifest, isolated)) {
    errors.push(
      `${from} downloads ${to}, which must only load on demand. Check for a static import, or a module that is imported both statically and with import().`
    )
  }

  if (errors.length > 0) {
    console.error(`\n${errors.join('\n')}`)
    process.exit(1)
  }
  console.log(`\nOK: ${results.length} assets within budget (gzipped).`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()

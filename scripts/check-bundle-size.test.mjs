import { describe, it, expect } from 'vitest'
import {
  checkBudgets,
  checkPages,
  filesFromManifest,
  findIsolationLeaks,
  globToRegExp
} from './check-bundle-size.mjs'

const budgets = [
  { pattern: 'theme.*.min.css', maxKb: 16 },
  { pattern: 'theme.*.min.js', maxKb: 5 },
  { pattern: '*.min.js', maxKb: 2 }
]

describe('globToRegExp', () => {
  it('matches * across any characters and escapes dots', () => {
    const re = globToRegExp('theme.*.min.js')
    expect(re.test('theme.CVygNVlh.min.js')).toBe(true)
    expect(re.test('themeXabcXminXjs')).toBe(false)
    expect(re.test('cart.theme.abc.min.js')).toBe(false)
  })
})

describe('filesFromManifest', () => {
  it('collects entry files and their CSS, without duplicates', () => {
    const files = filesFromManifest({
      a: { file: 'theme.1.min.js', css: ['theme.2.min.css'] },
      b: { file: 'cart.3.min.js' },
      c: { file: 'cart.3.min.js' },
      d: { file: 'font.4.woff2' }
    })
    expect(files).toEqual([
      'cart.3.min.js',
      'theme.1.min.js',
      'theme.2.min.css'
    ])
  })
})

describe('checkBudgets', () => {
  it('applies the first matching rule', () => {
    const [themeJs, island] = checkBudgets(
      [
        { file: 'theme.a.min.js', bytes: 4 * 1024 },
        { file: 'cart.b.min.js', bytes: 4 * 1024 }
      ],
      budgets
    )
    expect(themeJs.ok).toBe(true)
    expect(themeJs.rule.maxKb).toBe(5)
    expect(island.ok).toBe(false)
    expect(island.rule.maxKb).toBe(2)
  })

  it('fails a file that no rule covers', () => {
    const [result] = checkBudgets(
      [{ file: 'other.c.min.css', bytes: 10 }],
      budgets
    )
    expect(result.ok).toBe(false)
    expect(result.rule).toBeNull()
  })
})

describe('per-page checks', () => {
  // The shape of a real regression: a small shared chunk importing a helper
  // the bundler had stored in a developer-only panel.
  const manifest = {
    'theme.ts': { file: 'theme.js', dynamicImports: ['panel.ts', 'cart.ts'] },
    'cart.ts': { file: 'cart.js', imports: ['theme.ts', '_shared'] },
    'search.ts': { file: 'search.js', imports: ['_shared'] },
    _shared: { file: 'shared.js' },
    'panel.ts': { file: 'panel.js' }
  }
  const leaking = {
    ...manifest,
    _shared: { file: 'shared.js', imports: ['panel.ts'] }
  }
  const sizes = new Map([
    ['theme.js', 4 * 1024],
    ['cart.js', 1024],
    ['search.js', 1024],
    ['shared.js', 1024],
    ['panel.js', 90 * 1024]
  ])
  const page = {
    name: 'every page',
    entries: ['theme.ts', 'cart.ts', 'search.ts'],
    maxKb: 7
  }

  it('counts shared chunks once and leaves out dynamic imports', () => {
    const [result] = checkPages(manifest, sizes, [page])
    expect(result.bytes).toBe(7 * 1024)
    expect(result.ok).toBe(true)
  })

  it('fails a page that pulls in a heavy chunk through a small one', () => {
    const [result] = checkPages(leaking, sizes, [page])
    expect(result.bytes).toBe(97 * 1024)
    expect(result.ok).toBe(false)
  })

  it('fails a page that lists an entry the build lacks', () => {
    const [result] = checkPages(manifest, sizes, [
      { ...page, entries: ['theme.ts', 'renamed.ts'] }
    ])
    expect(result.missing).toEqual(['renamed.ts'])
    expect(result.ok).toBe(false)
  })

  it('names every module that reaches an isolated one statically', () => {
    expect(findIsolationLeaks(manifest, ['panel.ts'])).toEqual([])
    expect(findIsolationLeaks(leaking, ['panel.ts'])).toEqual([
      { from: 'cart.ts', to: 'panel.ts' },
      { from: 'search.ts', to: 'panel.ts' },
      { from: '_shared', to: 'panel.ts' }
    ])
  })

  it('lets isolated modules import each other', () => {
    const both = {
      'sdk.ts': { file: 'sdk.js' },
      'replay.ts': { file: 'replay.js', imports: ['sdk.ts'] }
    }
    expect(findIsolationLeaks(both, ['sdk.ts', 'replay.ts'])).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import { islandPreloadLiquid } from './island-preload.mjs'

const manifest = {
  'frontend/entrypoints/theme.ts': { file: 'theme.a.min.js' },
  'frontend/islands/product-form.ts': {
    file: 'product-form.b.min.js',
    imports: ['frontend/entrypoints/theme.ts', '_dom.c.min.js']
  },
  '_dom.c.min.js': { file: 'dom.c.min.js' }
}

describe('islandPreloadLiquid', () => {
  const liquid = islandPreloadLiquid(manifest)

  it('preloads the island and its shared chunks, not the entrypoint', () => {
    expect(liquid).toContain("{%- when 'product-form' -%}")
    expect(liquid).toContain("'product-form.b.min.js'")
    expect(liquid).toContain("'dom.c.min.js'")
    expect(liquid).not.toContain('theme.a.min.js')
  })

  it('drops ?v= from every link so the import reuses the preload', () => {
    const links = liquid.match(/<link[^\n]+/g)
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toContain("| asset_url | split: '?' | first }}")
    }
  })
})

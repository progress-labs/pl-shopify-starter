import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'

// Every section and snippet opens with documentation in the format
// docs/conventions.md#documentation describes, so tools can read it from the
// theme and show it to merchants. They match plain `{% … %}` tags and
// one-line `@field` and `@param` entries: anything else is silently skipped,
// which is what these tests catch.

// Written by the build, not by us.
const generated = ['vite-tag.liquid', 'island-preload.liquid']

const read = (dir) =>
  readdirSync(dir)
    .filter((file) => file.endsWith('.liquid') && !generated.includes(file))
    .map((file) => [
      `${dir}/${file}`,
      readFileSync(`${dir}/${file}`, 'utf8').replaceAll('\r\n', '\n')
    ])

const schemaOf = (source) => {
  const match = source.match(
    /{%-?\s*schema\s*-?%}([\s\S]*?){%-?\s*endschema\s*-?%}/
  )
  return match ? JSON.parse(match[1]) : {}
}
const withId = (settings = []) => settings.filter((setting) => setting.id)
const linesWith = (doc, tag) =>
  doc
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith(tag))

function expectTitleAndCategory(doc) {
  expect(doc).toMatch(/^\s*@category: \S.*$/m)
  expect(doc).toMatch(/^\s*@title: \S.*$/m)
}

describe('section documentation', () => {
  it.each(read('sections'))('%s', (_file, source) => {
    const doc = source.match(
      /^{% comment %}\s*README\s([\s\S]*?){% endcomment %}/
    )?.[1]
    expect(doc, 'starts with a {% comment %} README block').toBeDefined()
    expectTitleAndCategory(doc)

    // The documented settings are the schema's settings, in its order.
    // @field names can't hold a hyphen, so those settings go in the text.
    const { settings, blocks = [] } = schemaOf(source)
    const documented = linesWith(doc, '@field').map((line) => {
      const field = line.match(/^@field \*?(\w+) \| (\w+) \| \S/)
      expect(field, `"${line}" is @field name | type | text`).not.toBeNull()
      return `${field[1]} (${field[2]})`
    })
    expect(documented).toEqual(
      withId(settings)
        .filter(({ id }) => !id.includes('-'))
        .map(({ id, type }) => `${id} (${type})`)
    )

    const inText = [
      ...withId(settings).filter(({ id }) => id.includes('-')),
      ...blocks.flatMap((block) => withId(block.settings))
    ].map(({ id }) => id)
    expect(inText.filter((id) => !doc.includes(`\`${id}\``))).toEqual([])
  })
})

describe('snippet documentation', () => {
  it.each(read('snippets'))('%s', (_file, source) => {
    const doc = source.match(/^{% doc %}\n([\s\S]*?){% enddoc %}/)?.[1]
    expect(doc, 'starts with a {% doc %} block').toBeDefined()
    expectTitleAndCategory(doc)

    const badParams = linesWith(doc, '@param').filter(
      (line) => !/^@param \{\w+\} (\w+|\[\w+\]) - \S/.test(line)
    )
    expect(badParams, '@param {type} name - text').toEqual([])
    // A description that wraps would lose everything after its first line.
    expect(doc).not.toMatch(/^\s*@param.*\n[ \t]*[^@\s]/m)
  })
})

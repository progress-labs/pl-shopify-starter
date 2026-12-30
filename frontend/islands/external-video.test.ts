import { describe, it, expect, afterEach } from 'vitest'
import './external-video'

describe('external-video', () => {
  afterEach(() => document.body.replaceChildren())

  it('adds the player only when play is pressed', () => {
    document.body.innerHTML = `
      <external-video>
        <img><button type="button">Play</button>
        <template><iframe title="Video"></iframe></template>
      </external-video>`
    expect(document.querySelector('iframe')).toBeNull()

    document.querySelector('button')!.click()

    expect(document.querySelector('iframe')).not.toBeNull()
    expect(document.querySelector('button')).toBeNull()
  })
})

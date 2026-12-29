/**
 * @file `<external-video>` — swaps a YouTube or Vimeo video's picture for its
 * player when the shopper presses play.
 *
 * Expected DOM (snippets/external-video.liquid):
 *   <external-video client:visible>
 *     <img>
 *     <button type="button">…</button>
 *     <template><iframe …></iframe></template>
 *   </external-video>
 *
 * Events consumed: (none)
 * Events dispatched: (none)
 */
import { must } from '@/lib/dom'

class ExternalVideo extends window.HTMLElement {
  #controller?: AbortController

  connectedCallback() {
    const button = this.querySelector('button')
    // Moved in the page after it started: the player is already in place.
    if (!button) return
    const template = must<HTMLTemplateElement>(this, 'template')

    this.#controller = new AbortController()
    button.addEventListener(
      'click',
      () => {
        this.append(template.content.cloneNode(true))
        button.remove()
        this.querySelector('iframe')?.focus()
      },
      { signal: this.#controller.signal }
    )
  }

  disconnectedCallback() {
    this.#controller?.abort()
  }
}

window.customElements.define('external-video', ExternalVideo)

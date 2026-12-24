/**
 * @file `<cart-suggestions>` — products to add from the cart drawer.
 *
 * Liquid picks and renders them (sections/cart-suggestions.liquid). This
 * fetches that section when the drawer first opens, and again whenever the
 * drawer re-renders with different products in the cart: `data-url` names
 * those products, so a quantity change reuses the last response.
 *
 * Expected DOM:
 *   <cart-suggestions data-url="/cart?section_id=cart-suggestions&…" client:visible>
 *
 * Expected DOM in the fetched section:
 *   <div data-suggestions>
 *     <button data-variant-id="…">…</button>
 *     <p data-error role="alert"></p>
 *   </div>
 *
 * Events consumed: cart:error
 * Events dispatched: cart:add
 */
import { dispatchCartEvent, errorMessage, onCartEvent } from '@/lib/cart-events'
import { must } from '@/lib/dom'
import { captureException } from '@/lib/error-tracking'
import { SectionCache } from '@/lib/section-rendering'

const cache = new SectionCache()

/**
 * The variant this island is adding. Kept outside the element, because adding
 * re-renders the whole drawer and replaces it.
 */
let adding: string | undefined

class CartSuggestions extends window.HTMLElement {
  #cleanup?: () => void

  connectedCallback() {
    const controller = new AbortController()
    const { signal } = controller

    this.#focusAdded()
    void this.#load(signal)

    this.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>(
          'button[data-variant-id]'
        )
        if (button) this.#add(button)
      },
      { signal }
    )

    const offError = onCartEvent('error', ({ error, action }) => {
      if (!adding || action !== 'add') return
      adding = undefined
      this.querySelector('button[aria-disabled]')?.removeAttribute(
        'aria-disabled'
      )
      const message = this.querySelector('[data-error]')
      if (message) message.textContent = errorMessage(error)
    })

    this.#cleanup = () => {
      controller.abort()
      offError()
    }
  }

  disconnectedCallback() {
    this.#cleanup?.()
    this.#cleanup = undefined
  }

  async #load(signal: AbortSignal) {
    const url = this.dataset.url as string
    try {
      const doc = await cache.fetch(url, signal)
      if (signal.aborted) return
      const suggestions = doc.querySelector('[data-suggestions]')
      this.replaceChildren(...(suggestions ? [suggestions] : []))
    } catch (error) {
      if (signal.aborted) return
      // The cart works without suggestions, so the shopper sees none.
      captureException(error, {
        tags: { component: 'cart-suggestions' },
        extra: { url }
      })
    }
  }

  #add(button: HTMLButtonElement) {
    // One at a time: a second add would cancel the first one's request.
    if (adding) return
    adding = button.dataset.variantId as string
    button.setAttribute('aria-disabled', 'true')
    must(this, '[data-error]').textContent = ''
    dispatchCartEvent('add', { variantId: adding, quantity: 1 })
  }

  /**
   * The re-render after an add removes the focused button, so move focus to
   * the product it added.
   */
  #focusAdded() {
    if (!adding) return
    const dialog = this.closest('dialog')
    const line = dialog
      ?.querySelector(`[data-key^="${adding}:"]`)
      ?.closest('.cart-item')
    adding = undefined
    ;(line?.querySelector<HTMLElement>('.cart-item-name') ?? dialog)?.focus()
  }
}

window.customElements.define('cart-suggestions', CartSuggestions)

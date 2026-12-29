/**
 * @file `<gift-card-recipient>` — shows the recipient fields of a gift card
 * when the shopper ticks the box, and has the browser check them.
 *
 * Expected DOM (snippets/gift-card-recipient.liquid), inside the product form:
 *   <gift-card-recipient client:idle>
 *     <input type="checkbox" data-toggle>
 *     <fieldset data-fields hidden disabled>
 *       <input type="date" data-date>
 *       <input type="hidden" data-offset>
 *     </fieldset>
 *   </gift-card-recipient>
 *
 * Events consumed: (none)
 * Events dispatched: (none)
 */
import { must } from '@/lib/dom'

/** Shopify schedules a gift card at most this many days ahead. */
const MAX_DAYS = 90

/** A day in the shopper's own time zone, as a date input's yyyy-mm-dd. */
function localDate(daysAhead = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + daysAhead)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

class GiftCardRecipient extends window.HTMLElement {
  #controller?: AbortController

  connectedCallback() {
    const toggle = must<HTMLInputElement>(this, '[data-toggle]')
    const fields = must<HTMLFieldSetElement>(this, '[data-fields]')
    const date = must<HTMLInputElement>(this, '[data-date]')

    date.min = localDate()
    date.max = localDate(MAX_DAYS)
    must<HTMLInputElement>(this, '[data-offset]').value = String(
      new Date().getTimezoneOffset()
    )
    // The form skips the browser's checks for ordinary products. Here they
    // catch a missing or misspelled email before anything is added.
    if (toggle.form) toggle.form.noValidate = false

    const sync = () => {
      fields.hidden = !toggle.checked
      fields.disabled = !toggle.checked
    }
    this.#controller = new AbortController()
    toggle.addEventListener('change', sync, {
      signal: this.#controller.signal
    })
    // The browser can restore a ticked box when the shopper comes back.
    sync()
  }

  disconnectedCallback() {
    this.#controller?.abort()
  }
}

window.customElements.define('gift-card-recipient', GiftCardRecipient)

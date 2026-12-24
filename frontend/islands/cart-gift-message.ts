/**
 * @file `<cart-gift-message>` — saves the gift message as a cart attribute.
 *
 * The field is named `attributes[<attribute>]`, so submitting the cart form
 * saves it without this island. The island saves it as soon as the shopper
 * leaves the field, so it survives closing the drawer.
 *
 * @fires cart:attributes-updated - On success (`{ attributes, cart }`)
 * @fires cart:error              - On failure (`{ error, action: 'attributes-update' }`)
 */
import { updateCartAttributes } from '@/lib/cart-update'
import { must } from '@/lib/dom'

class CartGiftMessage extends window.HTMLElement {
  private controller?: AbortController

  connectedCallback() {
    const field = must<HTMLTextAreaElement>(this, 'textarea')
    this.controller = new AbortController()

    field.addEventListener(
      'change',
      () => {
        // The cart page can hold two of these, its own and the drawer's.
        // Checking out from one submits its field, so keep them the same.
        document
          .querySelectorAll<HTMLTextAreaElement>('cart-gift-message textarea')
          .forEach((other) => (other.value = field.value))

        void updateCartAttributes({
          attributes: { [this.dataset.attribute ?? '']: field.value.trim() }
        })
      },
      { signal: this.controller.signal }
    )
  }

  disconnectedCallback() {
    this.controller?.abort()
  }
}

window.customElements.define('cart-gift-message', CartGiftMessage)

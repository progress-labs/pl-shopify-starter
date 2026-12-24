/**
 * Cart note and attributes
 *
 * Saves the parts of a cart that aren't line items, through /cart/update.js.
 * Kept out of cart-api.ts so that only the islands that use it download it.
 *
 * Functions:
 *   - updateCartNote({ note })
 *   - updateCartAttributes({ attributes })
 *
 * Events dispatched:
 *   - cart:note-updating/updated       - Cart note lifecycle
 *   - cart:attributes-updating/updated - Cart attributes lifecycle
 *   - cart:error                       - Any API error
 */
import {
  acquireSignal,
  isAbortError,
  type CartApiResponse
} from '@/lib/cart-api'
import { dispatchCartEvent } from '@/lib/cart-events'
import { fetchConfig } from '@/lib/utils'

/**
 * Posts a change to /cart/update.js. The cart's lines don't change, so it
 * asks for no sections back.
 * @returns Cart state on success, undefined on error
 */
async function postCartUpdate(
  body: { note: string } | { attributes: Record<string, string> },
  action: 'note-update' | 'attributes-update',
  onSuccess: (cart: CartApiResponse) => void
): Promise<unknown> {
  try {
    const response = await fetch(window.routes.cart_update_url, {
      ...fetchConfig(),
      body: JSON.stringify(body),
      signal: acquireSignal(action)
    })

    if (
      !response.ok &&
      !response.headers.get('content-type')?.includes('json')
    ) {
      dispatchCartEvent('error', {
        error: window.cartStrings.error,
        failed: true,
        action
      })
      return
    }

    const cart = (await response.json()) as CartApiResponse

    if (cart.status) {
      dispatchCartEvent('error', {
        error: cart.description ?? window.cartStrings.error,
        action
      })
      return
    }

    onSuccess(cart)
    return cart
  } catch (e) {
    if (isAbortError(e)) return
    dispatchCartEvent('error', {
      error: e instanceof Error ? e : String(e),
      action
    })
  }
}

/**
 * Update the cart note
 * @returns Cart state on success, undefined on error
 */
export function updateCartNote({ note }: { note: string }): Promise<unknown> {
  dispatchCartEvent('note-updating', { note })
  return postCartUpdate({ note }, 'note-update', (cart) =>
    dispatchCartEvent('note-updated', { note, cart })
  )
}

/**
 * Update cart attributes. Attributes left out keep their value.
 * @returns Cart state on success, undefined on error
 */
export function updateCartAttributes({
  attributes
}: {
  attributes: Record<string, string>
}): Promise<unknown> {
  dispatchCartEvent('attributes-updating', { attributes })
  return postCartUpdate({ attributes }, 'attributes-update', (cart) =>
    dispatchCartEvent('attributes-updated', { attributes, cart })
  )
}

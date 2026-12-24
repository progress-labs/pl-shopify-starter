/**
 * Cart updates
 *
 * Changes a cart's items, note and attributes. Kept out of cart-api.ts, which
 * every page loads, so that only the islands that use it download it.
 *
 * Functions:
 *   - updateCartItem({ line, quantity, sections })
 *   - updateCartNote({ note })
 *   - updateCartAttributes({ attributes })
 *
 * Events dispatched:
 *   - cart:updating/updated            - Update quantity lifecycle
 *   - cart:removing/removed            - Remove item lifecycle (quantity = 0)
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

interface CartUpdateDetail {
  /** 1-based line item index */
  line: string | number
  /** New quantity (0 = remove) */
  quantity: number | string
  /** Section IDs to re-render */
  sections?: string[]
  /** The line item's key (`item.key`), passed on to cart:updating */
  key?: string
}

/**
 * Update a line item's quantity in the cart
 * @returns Cart state on success, undefined on error
 */
export async function updateCartItem({
  line,
  quantity,
  sections = [],
  key
}: CartUpdateDetail): Promise<unknown> {
  if (!line) {
    dispatchCartEvent('error', {
      error: 'No line item index provided',
      action: 'update'
    })
    return
  }

  const isRemoving = parseInt(String(quantity), 10) === 0

  dispatchCartEvent('updating', { line, quantity, ...(key ? { key } : {}) })

  if (isRemoving) {
    dispatchCartEvent('removing', { line })
  }

  const body = {
    line,
    quantity: parseInt(String(quantity), 10),
    sections,
    sections_url: window.location.pathname
  }

  try {
    const response = await fetch(window.routes.cart_change_url, {
      ...fetchConfig(),
      body: JSON.stringify(body),
      signal: acquireSignal(`change:${line}`)
    })

    if (
      !response.ok &&
      !response.headers.get('content-type')?.includes('json')
    ) {
      dispatchCartEvent('error', {
        error: window.cartStrings.error,
        failed: true,
        action: isRemoving ? 'remove' : 'update',
        line
      })
      return
    }

    const data = (await response.json()) as CartApiResponse

    if (data.status) {
      dispatchCartEvent('error', {
        error: data.description ?? window.cartStrings.error,
        action: isRemoving ? 'remove' : 'update',
        line
      })
      return
    }

    dispatchCartEvent('updated', {
      line,
      cart: data,
      sections: data.sections
    })

    if (isRemoving) {
      dispatchCartEvent('removed', {
        line,
        cart: data,
        sections: data.sections
      })
    }

    return data
  } catch (e) {
    if (isAbortError(e)) return
    dispatchCartEvent('error', {
      error: e instanceof Error ? e : String(e),
      action: isRemoving ? 'remove' : 'update',
      line
    })
  }
}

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

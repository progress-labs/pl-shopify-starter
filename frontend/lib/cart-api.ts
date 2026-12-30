/**
 * Cart API
 *
 * Adds to the cart and dispatches events for UI components to react to.
 *
 * Functions:
 *   - addToCart({ variantId, quantity, properties, sellingPlanId })
 *
 * Events dispatched:
 *   - cart:adding/added - Add to cart lifecycle
 *   - cart:error        - Any API error
 *
 * This module is part of the entry script. Changes to a cart that already has
 * something in it, which only lazy islands make, are in cart-update.ts.
 */

import { CartAddDetail, dispatchCartEvent } from '@/lib/cart-events'
import { fetchConfig } from '@/lib/utils'

interface CartAddRequestBody {
  id: number
  quantity: number
  sections: string[]
  sections_url: string
  properties?: Record<string, string>
  selling_plan?: number
}

/**
 * Shape of a /cart/*.js JSON response. Shopify signals errors in the body
 * with a status and description; success responses carry the requested
 * section HTML alongside the cart (or line item) fields.
 */
export interface CartApiResponse {
  status?: number | string
  description?: string
  sections: Record<string, string | null>
  [key: string]: unknown
}

/**
 * Sections the add-to-cart response should re-render. With a drawer present,
 * ask it; without one the shopper is redirected to /cart after adding, so
 * only the icon bubble needs refreshing.
 */
function getSectionsToRender(): string[] {
  const cartDrawer = document.querySelector('cart-drawer')
  if (cartDrawer) {
    // The drawer island is a separate lazy chunk — the element can exist in
    // the DOM before its class has been upgraded. Fall back to the same ids
    // the upgraded class returns rather than calling a missing method.
    if (typeof cartDrawer.getSectionsToRender === 'function') {
      return cartDrawer.getSectionsToRender().map((section) => section.id)
    }
    return ['cart-drawer', 'cart-icon-bubble']
  }
  return ['cart-icon-bubble']
}

/**
 * One in-flight request per logical cart operation. Shopify's cart endpoints
 * are not safely concurrent, and without cancellation the *older* of two
 * overlapping responses can win the section render. Starting a new request
 * for the same key aborts the previous one.
 */
const inFlight = new Map<string, AbortController>()

export function acquireSignal(key: string): AbortSignal {
  inFlight.get(key)?.abort()
  const controller = new AbortController()
  inFlight.set(key, controller)
  return controller.signal
}

export function isAbortError(e: unknown): boolean {
  return e instanceof DOMException && e.name === 'AbortError'
}

/**
 * The message to show for a refused add. Shopify describes a rejected gift
 * card recipient as lists of messages by field instead of text.
 */
function descriptionText(description?: string | Record<string, string[]>) {
  return typeof description === 'object'
    ? Object.values(description).flat().join(' ')
    : description
}

export async function addToCart({
  variantId,
  quantity = 1,
  properties,
  sellingPlanId
}: CartAddDetail): Promise<void> {
  if (!variantId) {
    dispatchCartEvent('error', {
      error: 'No variant ID provided',
      action: 'add'
    })
    return
  }

  dispatchCartEvent('adding', {
    variantId,
    quantity
  })

  const body: CartAddRequestBody = {
    id: Number(variantId),
    quantity,
    sections: getSectionsToRender(),
    sections_url: window.location.pathname
  }

  if (properties) {
    body.properties = properties
  }

  if (sellingPlanId) {
    body.selling_plan = Number(sellingPlanId)
  }

  try {
    const response = await fetch(window.routes.cart_add_url, {
      ...fetchConfig(),
      body: JSON.stringify(body),
      signal: acquireSignal('add')
    })

    if (
      !response.ok &&
      !response.headers.get('content-type')?.includes('json')
    ) {
      dispatchCartEvent('error', {
        error: window.cartStrings.error,
        failed: true,
        action: 'add'
      })
      return
    }

    const data = (await response.json()) as CartApiResponse

    if (data.status) {
      // Shopify returns status property on error
      dispatchCartEvent('error', {
        error: descriptionText(data.description) ?? window.cartStrings.error,
        action: 'add'
      })
      return
    }

    dispatchCartEvent('added', {
      variantId: Number(variantId),
      quantity,
      response: data,
      sections: data.sections
    })
  } catch (e) {
    if (isAbortError(e)) return
    dispatchCartEvent('error', {
      error: e instanceof Error ? e : String(e),
      action: 'add'
    })
  }
}

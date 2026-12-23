/**
 * @file Publishes the theme's own tracking events to Shopify's web pixels.
 *
 * Shopify already tells pixels about page, product, collection, cart page and
 * checkout events, and themes can't resend those. This module adds only what
 * Shopify doesn't track, as custom events named `pl:<event>`. The router pixel
 * (pixels/router.js) puts both kinds in one format and sends them to Klaviyo
 * and other vendors.
 *
 * Off unless Theme settings > Event tracking is on, and nothing is published
 * until the shopper allows analytics. lib/standard-events.ts loads this module.
 *
 * To add an event: give it a type in {@link TrackingEventMap}, publish it from
 * {@link initTracking}, and map it in pixels/router.js.
 *
 * https://shopify.dev/docs/api/web-pixels-api/emitting-data
 */
import type { StandardEventCart } from 'https://cdn.shopify.com/storefront/standard-events.js'
import { onAnalyticsConsent } from '@/lib/consent'

declare global {
  interface ShopifyGlobal {
    analytics?: {
      publish?: (name: string, data: Record<string, unknown>) => unknown
    }
  }
}

/** Each event's data. The router adds the ID, time and page address. */
export interface TrackingEventMap {
  cart_drawer_opened: {
    /** Cart total in the shopper's currency */
    value: number
    currency: string
    /** Units in the cart */
    quantity: number
  }
}

/**
 * How long to wait after the drawer opens before reading the cart. Adding a
 * product opens the drawer first and swaps in the new cart a moment later.
 */
export const CART_SETTLE_MS = 500

export function publishTrackingEvent<K extends keyof TrackingEventMap>(
  name: K,
  data: TrackingEventMap[K]
): void {
  window.Shopify?.analytics?.publish?.(`pl:${name}`, { ...data })
}

type CartViewEvent = Event & {
  context?: string
  cart?: StandardEventCart | null
}

/**
 * Publishes `cart_drawer_opened` once per opening. Shopify's cart view event
 * can't be counted directly: it repeats each time the open drawer is
 * re-rendered. The last one in the settle time carries the current cart.
 */
function trackCartDrawer(signal: AbortSignal): void {
  let opened: Element | null = null
  let latest: StandardEventCart | null = null

  document.addEventListener(
    'shopify:cart:view',
    (event: CartViewEvent) => {
      if (event.context !== 'dialog') return
      latest = event.cart ?? latest

      const dialog = (event.target as Element).closest('dialog')
      if (!dialog || dialog === opened) return
      opened = dialog
      dialog.addEventListener('close', () => (opened = null), { once: true })

      setTimeout(() => {
        // Consent may have been withdrawn while waiting.
        if (signal.aborted || !latest) return
        const { amount, currencyCode } = latest.cost.totalAmount
        publishTrackingEvent('cart_drawer_opened', {
          value: Number(amount),
          currency: currencyCode,
          quantity: latest.totalQuantity
        })
      }, CART_SETTLE_MS)
    },
    { signal }
  )
}

/**
 * Starts tracking once the shopper allows analytics and stops if they withdraw
 * it. Returns a function that stops for good.
 */
export function initTracking(): () => void {
  let controller: AbortController | undefined

  const stop = () => {
    controller?.abort()
    controller = undefined
  }
  const offConsent = onAnalyticsConsent((allowed) => {
    if (!allowed) return stop()
    if (controller) return
    controller = new AbortController()
    trackCartDrawer(controller.signal)
  })

  return () => {
    offConsent()
    stop()
  }
}

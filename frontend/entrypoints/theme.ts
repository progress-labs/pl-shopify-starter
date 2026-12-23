/**
 * @file Theme entrypoint — bootstraps the client-side runtime.
 *
 * Initialization sequence:
 * 1. Polyfills Vite module preloading.
 * 2. Registers the cart API event listeners.
 * 3. Boots the island hydration engine (`revive`), which discovers and
 *    lazily loads all Web Component islands in `frontend/islands/`.
 * 4. Opens the cart drawer from the header icon and loads its islands on
 *    first use.
 * 5. Refreshes the cart when the browser restores the page from memory.
 * 6. Enhances native `<details>` disclosure widgets with ARIA attributes
 *    and keyboard support via `initDisclosureWidgets`.
 * 7. Loads the DialKit tuning panel when it is enabled in Theme settings >
 *    Developer tools (a no-op otherwise).
 * 8. Hooks up Shopify's standard storefront events and actions, so apps can
 *    follow and drive the cart without reloading the page.
 */
import 'vite/modulepreload-polyfill'
import '@/lib/cart-init.js'

import { islands, revive } from '@/lib/revive.js'

import { initDisclosureWidgets } from '@/lib/a11y'
import { initCartDrawer } from '@/lib/cart-drawer-loader'
import { loadDialKit } from '@/lib/dialkit'
import {
  configureStandardActions,
  refreshCartOnReturn
} from '@/lib/standard-actions'

const summaries = document.querySelectorAll<HTMLElement>(
  '[id^="Details-"] summary'
)

revive(islands)
initCartDrawer()
refreshCartOnReturn()
initDisclosureWidgets(summaries)

// layout/theme.liquid calls this on DOMContentLoaded, from a listener it
// registers above content_for_header, so the theme configures the actions
// before any app does.
window.__configureStandardActions = configureStandardActions
// The standard events bridge is its own chunk, which keeps the entry script
// within its size budget. Every caller loads it with import(): importing it
// statically as well makes the bundler add a helper that it may store in an
// unrelated chunk, which then downloads on every page. It resolves well
// before a shopper can touch the cart. dispatchPageView also loads Shopify's
// events library (after DOMContentLoaded), which defines <view-event> for
// the product, collection and cart views.
void import('@/lib/standard-events').then((m) => {
  m.initStandardCartEvents()
  m.dispatchPageView()
})

// Sentry loads as its own deferred chunk so the SDK stays off the critical
// path. captureException calls made before it resolves are buffered by
// lib/error-tracking.
if (window.__SENTRY_DSN__) {
  const bootSentry = () => {
    void import('@/lib/sentry.js').then((m) => m.initSentry())
  }
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(bootSentry, { timeout: 5000 })
  } else {
    setTimeout(bootSentry, 2000)
  }
}

// DialKit is a developer tool: its chunk loads only when the theme setting
// is on (and, by default, only inside the theme editor).
if (window.__theme?.dialkit?.enabled) {
  const bootDialKit = () => void loadDialKit()
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(bootDialKit, { timeout: 3000 })
  } else {
    setTimeout(bootDialKit, 1000)
  }
}

/**
 * @file Opens the cart drawer without its island, and loads the island on
 * first use.
 *
 * The drawer is a native `<dialog>` that Liquid has already filled in, so it
 * can open before any of its JavaScript arrives. The islands download when the
 * shopper points at, focuses or presses the header cart icon, or adds
 * something to the cart, so pages where nobody uses the cart never fetch them.
 *
 * Runs from the entrypoint, so keep it small.
 */
import { onCartEvent } from '@/lib/cart-events'
import { captureException } from '@/lib/error-tracking'

const ICON = '#cart-icon-bubble'

let loading: Promise<unknown> | undefined

/** Download the drawer's islands. A failed download is tried again next time. */
export function loadCartDrawer(): Promise<unknown> {
  loading ??= Promise.all([
    import('@/islands/cart-drawer'),
    import('@/islands/cart-drawer-items')
  ]).catch((error) => {
    loading = undefined
    throw error
  })
  return loading
}

function preload() {
  void loadCartDrawer().catch(() => {
    // The drawer still opens; whatever needs the island reports the failure.
  })
}

/** Open the drawer. Returns false when the page doesn't have one. */
export function openCartDrawer(): boolean {
  const dialog = document.querySelector<HTMLDialogElement>('#CartDrawer')
  if (!dialog) return false
  if (!dialog.open) dialog.showModal()
  preload()
  return true
}

/**
 * Wire the header cart icon and `cart:*` events to the drawer. The icon stays
 * a link to /cart, so it works without JavaScript and in themes set to use the
 * cart page. Listeners sit on the document because the theme editor replaces
 * the header.
 */
export function initCartDrawer(signal?: AbortSignal) {
  if (!document.querySelector('cart-drawer')) return

  const icon = document.querySelector(ICON)
  icon?.setAttribute('role', 'button')
  icon?.setAttribute('aria-haspopup', 'dialog')

  const onIcon = (event: Event) =>
    Boolean((event.target as Element | null)?.closest?.(ICON))

  for (const type of ['pointerover', 'focusin', 'touchstart']) {
    document.addEventListener(type, (event) => onIcon(event) && preload(), {
      passive: true,
      signal
    })
  }
  document.addEventListener(
    'click',
    (event) => {
      // Leave "open in a new tab" clicks to the browser.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      if (onIcon(event) && openCartDrawer()) event.preventDefault()
    },
    { signal }
  )
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.code === 'Space' && onIcon(event) && openCartDrawer())
        event.preventDefault()
    },
    { signal }
  )

  const offAdding = onCartEvent('adding', preload)
  const offAdded = onCartEvent('added', (detail) => {
    // Once defined, the island listens for this event itself.
    if (window.customElements.get('cart-drawer')) return
    loadCartDrawer().then(
      () => {
        const drawer = document.querySelector('cart-drawer')
        drawer?.renderContents(detail)
        drawer?.open()
      },
      (error) => {
        captureException(error, { tags: { island: 'cart-drawer' } })
        // Without the island the drawer would show the old cart.
        window.location.assign(window.routes.cart_url)
      }
    )
  })
  signal?.addEventListener('abort', () => {
    offAdding()
    offAdded()
  })
}

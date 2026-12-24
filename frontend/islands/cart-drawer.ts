/**
 * @file `<cart-drawer>` — slide-out cart built on a native modal `<dialog>`.
 *
 * The dialog (`#CartDrawer`) provides focus containment, Escape-to-close and
 * focus return. lib/cart-drawer-loader.ts opens it from the header cart icon
 * and downloads this island on first use. The island opens it on `cart:added`,
 * re-renders its contents, and adds backdrop click-to-close.
 */
import { onCartEvent, CartAddedDetail } from '@/lib/cart-events'
import {
  closeOnBackdropClick,
  openDialog,
  polyfillInvokerCommands
} from '@/lib/dialog'
import { must } from '@/lib/dom'
import { withViewTransition } from '@/lib/view-transition'

interface CartAddResponseSections {
  sections?: Record<string, string | null>
}

export class CartDrawer extends window.HTMLElement {
  #cleanup?: () => void

  get dialog() {
    return must<HTMLDialogElement>(this, 'dialog')
  }

  connectedCallback() {
    const controller = new AbortController()
    const { signal } = controller
    const dialog = this.dialog

    closeOnBackdropClick(dialog, signal)
    polyfillInvokerCommands(dialog, signal)

    const offAdded = onCartEvent('added', (detail) => {
      this.renderContents(detail)
      this.open()
    })

    // The whole drawer can be replaced by a section re-render; without
    // cleanup the detached instance stays subscribed to cart:added.
    this.#cleanup = () => {
      controller.abort()
      offAdded()
    }
  }

  disconnectedCallback() {
    this.#cleanup?.()
    this.#cleanup = undefined
  }

  /** Open the drawer. The dialog returns focus to the opener on close. */
  open() {
    openDialog(this.dialog)
  }

  close() {
    this.dialog.close()
  }

  /**
   * @param detail - cart:added event detail
   */
  renderContents(detail: CartAddedDetail) {
    const sections =
      detail.sections || (detail.response as CartAddResponseSections)?.sections
    withViewTransition(() => {
      this.getSectionsToRender().forEach((section) => {
        const sectionElement = must(
          document,
          section.selector ?? `#${section.id}`
        )
        sectionElement.innerHTML = this.getSectionInnerHTML(
          sections[section.id] ?? '',
          section.selector
        )
      })
      this.restoreFocus()
    })
  }

  /**
   * Under a view transition the contents are swapped after the drawer opens,
   * which removes the element that showModal() focused and drops focus to
   * the page body. Put it back on the dialog, so its name is read out.
   */
  restoreFocus() {
    const { dialog } = this
    if (dialog.open && !dialog.contains(document.activeElement)) dialog.focus()
  }

  getSectionInnerHTML(html: string, selector: string = '.shopify-section') {
    return must(
      new window.DOMParser().parseFromString(html, 'text/html'),
      selector
    ).innerHTML
  }

  getSectionsToRender() {
    return [
      {
        id: 'cart-drawer',
        selector: '#CartDrawer'
      },
      {
        id: 'cart-icon-bubble'
      }
    ]
  }
}

window.customElements.define('cart-drawer', CartDrawer)

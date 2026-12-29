/**
 * @file `<sticky-add-to-cart>` — bar that follows the shopper once Add to cart
 * has scrolled off the top of the screen. It steps aside for the footer.
 *
 * Its button submits the page's product form, so the variant, quantity,
 * subscription and gift card fields all apply. What it shows is copied from
 * the page whenever the page changes, so no other island needs to know it's
 * there.
 *
 * Expected DOM (snippets/sticky-add-to-cart.liquid):
 *   <sticky-add-to-cart data-section="{sectionId}" data-visible="false" client:idle>
 *     <img>                                      (optional)
 *     <p data-choice>Large / Blue</p>            (optional)
 *     <div data-product-price>…</div>            (optional)
 *     <button type="submit" form="product-form-{sectionId}" data-add>…</button>
 *   </sticky-add-to-cart>
 *
 * and on the page:
 *   #product-form-{sectionId} [name="add"]
 *   #MainProduct-{sectionId} [data-product-gallery]          (optional)
 *   #ProductInfo-{sectionId} [data-product-price]            (optional)
 *   variant-radios or variant-selects in #ProductInfo-{sectionId}  (optional)
 *
 * Events consumed: cart:added, cart:error
 * Events dispatched: (none)
 */
import { onCartEvent } from '@/lib/cart-events'
import { must } from '@/lib/dom'

class StickyAddToCart extends window.HTMLElement {
  #cleanup?: () => void

  connectedCallback() {
    const { section } = this.dataset
    const source = document.querySelector<HTMLButtonElement>(
      `#product-form-${section} [name="add"]`
    )
    // Without the Buy buttons block there is nothing to add: stay hidden.
    if (!source) return

    const button = must<HTMLButtonElement>(this, '[data-add]')
    const price = this.querySelector('[data-product-price]')
    const choice = this.querySelector('[data-choice]')
    const info = document.getElementById(`ProductInfo-${section}`)
    const sourcePrice = info?.querySelector('[data-product-price]')
    const picker = info?.querySelector('variant-radios, variant-selects')

    const copyButton = () => {
      button.disabled = source.disabled
      button.ariaDisabled = source.ariaDisabled
      button.textContent = source.textContent.trim()
    }
    const copyPrice = () => {
      if (!price || !sourcePrice) return
      price.innerHTML = sourcePrice.innerHTML
      // The picker hides the price of a combination that doesn't exist.
      price.classList.toggle(
        'invisible',
        sourcePrice.classList.contains('invisible')
      )
    }
    const copyChoice = () => {
      if (!choice || !picker) return
      choice.textContent = Array.from(
        picker.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
          'input:checked, select'
        ),
        ({ value }) => value
      ).join(' / ')
    }

    const buttonObserver = new MutationObserver(copyButton)
    buttonObserver.observe(source, {
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled'],
      childList: true,
      characterData: true,
      subtree: true
    })
    const priceObserver = new MutationObserver(copyPrice)
    if (sourcePrice) {
      priceObserver.observe(sourcePrice, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        characterData: true,
        subtree: true
      })
    }

    // The gallery moves the chosen variant's photo to the front.
    const image = this.querySelector('img')
    const gallery = document.querySelector(
      `#MainProduct-${section} [data-product-gallery]`
    )
    const galleryObserver = new MutationObserver(() => {
      const first = gallery?.querySelector('img')
      if (!image || !first) return
      image.srcset = first.srcset
      image.src = first.src
    })
    if (gallery) galleryObserver.observe(gallery, { childList: true })

    let passed = false
    let atFooter = false
    const update = () => {
      this.dataset.visible = String(passed && !atFooter)
    }
    // The area watched reaches far below the screen, so the button only leaves
    // it over the top. Watching the screen alone would miss a fast scroll that
    // jumps from above the button to below it.
    const buttonPosition = new IntersectionObserver(
      (entries) => {
        passed = !entries[entries.length - 1].isIntersecting
        update()
      },
      { rootMargin: '0px 0px 1000000px 0px' }
    )
    buttonPosition.observe(source)
    const footerPosition = new IntersectionObserver((entries) => {
      atFooter = entries[entries.length - 1].isIntersecting
      update()
    })
    const footer = document.querySelector('footer')
    if (footer) footerPosition.observe(footer)

    const controller = new AbortController()
    const { signal } = controller
    picker?.addEventListener('change', copyChoice, { signal })
    let submitted = false
    button.addEventListener('click', () => (submitted = true), { signal })
    // The message shows by the form, which is off screen.
    const offError = onCartEvent('error', ({ action }) => {
      if (submitted && action === 'add') {
        source.scrollIntoView({ block: 'center' })
      }
      submitted = false
    })
    const offAdded = onCartEvent('added', () => (submitted = false))

    copyButton()
    copyPrice()
    copyChoice()

    this.#cleanup = () => {
      controller.abort()
      buttonObserver.disconnect()
      priceObserver.disconnect()
      galleryObserver.disconnect()
      buttonPosition.disconnect()
      footerPosition.disconnect()
      offError()
      offAdded()
    }
  }

  disconnectedCallback() {
    this.#cleanup?.()
    this.#cleanup = undefined
  }
}

window.customElements.define('sticky-add-to-cart', StickyAddToCart)

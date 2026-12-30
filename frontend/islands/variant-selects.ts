/**
 * Variant Selects Island
 *
 * Expected data attributes:
 *   - data-section {string}           - Section ID for targeting DOM elements
 *   - data-url {string}               - Product URL (e.g. /products/my-product)
 *   - data-original-section {string}  - Original section ID (for theme editor)
 *   - data-update-url {string}        - "false" to skip URL updates
 *   - data-product-id, data-product-title, data-product-handle,
 *     data-option-names (JSON array), data-currency
 *                                     - for the shopify:product:select event
 *
 *   - data-ask-shopify {boolean}      - Set on products with over 250 variants
 *
 * Every radio button or <option> has data-option-value-id and
 * data-available. "false" crosses it out: nothing with it can be bought,
 * given the choices in the options before it. It can still be picked.
 *
 * Up to 250 variants, the list on the page says what is available. Liquid
 * lists no more than that, so above it each choice is looked up through the
 * Section Rendering API, with the same request that updates the price.
 *
 * Expects a <script type="application/json"> child containing a trimmed
 * variants array emitted by blocks/variant-picker.liquid — only the fields
 * this island reads are serialized.
 */
import { markAvailability, copyAvailability } from '@/lib/variant-availability'
import { must } from '@/lib/dom'
import { SectionCache } from '@/lib/section-rendering'
import { captureException } from '@/lib/error-tracking'
import type { ProductSelection } from '@/lib/standard-events'

interface VariantData {
  id: number
  available: boolean
  options: string[]
  title?: string
  /** In the currency's minor unit (cents) */
  price?: number
}

/** Structural type for the sibling `<product-form>` custom element. */
interface ProductFormElement extends Element {
  handleErrorMessage(message?: string): void
}

export default class VariantSelects extends window.HTMLElement {
  options!: string[]
  currentVariant?: VariantData
  variantData?: VariantData[]
  #fetchController?: AbortController
  #sectionCache = new SectionCache()

  constructor() {
    super()
    this.addEventListener('change', () => this.onVariantChange())
  }

  onVariantChange() {
    this.updateOptions()
    this.updateMasterId()
    this.toggleAddButton(true, '')
    this.removeErrorMessage()

    if (this.asksShopify) {
      void this.renderProductInfo()
      return
    }
    markAvailability(this, this.getVariantData(), this.options)
    this.applyVariant()
    if (this.currentVariant) void this.renderProductInfo()
  }

  get asksShopify() {
    return this.hasAttribute('data-ask-shopify')
  }

  /** The query that makes Shopify render the section for the current choice. */
  get choiceQuery() {
    if (!this.asksShopify) return `variant=${this.currentVariant?.id}`
    const ids = Array.from(
      this.querySelectorAll<HTMLElement>('input:checked, option:checked'),
      ({ dataset }) => dataset.optionValueId
    )
    return `option_values=${ids.join(',')}`
  }

  applyVariant() {
    if (!this.currentVariant) {
      this.setUnavailable()
    } else {
      this.updateURL()
      this.updateVariantInput()
    }
    this.dispatchProductSelect()
  }

  /** Tells apps which options the shopper picked (standard storefront event). */
  dispatchProductSelect() {
    const { productId, productTitle, productHandle, optionNames, currency } =
      this.dataset
    if (!productId || !productHandle || !optionNames) return

    const names = JSON.parse(optionNames) as string[]
    const selectedOptions = names.map((name, index) => ({
      name,
      value: this.options[index]
    }))
    const variant = this.currentVariant
    const selection: ProductSelection = {
      product: {
        id: `gid://shopify/Product/${productId}`,
        title: productTitle ?? '',
        handle: productHandle
      },
      selectedOptions,
      variant: variant
        ? {
            id: `gid://shopify/ProductVariant/${variant.id}`,
            title: variant.title ?? '',
            availableForSale: variant.available,
            price: {
              amount: ((variant.price ?? 0) / 100).toFixed(2),
              currencyCode: currency ?? ''
            },
            selectedOptions
          }
        : null
    }
    // import() rather than a static import: see entrypoints/theme.ts
    void import('@/lib/standard-events').then((m) => {
      m.dispatchProductSelect(this, selection)
    })
  }

  updateOptions() {
    this.options = Array.from(
      this.querySelectorAll('select'),
      (select) => select.value
    )
  }

  updateMasterId() {
    this.currentVariant = this.getVariantData().find((variant) =>
      variant.options.every((option, index) => this.options[index] === option)
    )
  }

  updateURL() {
    if (!this.currentVariant || this.dataset.updateUrl === 'false') return
    window.history.replaceState(
      {},
      '',
      `${this.dataset.url}?variant=${this.currentVariant.id}`
    )
  }

  updateVariantInput() {
    const productForms = document.querySelectorAll(
      `#product-form-${this.dataset.section}, #product-form-installment-${this.dataset.section}`
    )
    productForms.forEach((productForm) => {
      const input = must<HTMLInputElement>(productForm, 'input[name="id"]')
      input.value = String(this.currentVariant!.id)
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
  }

  removeErrorMessage() {
    const section = this.closest('section')
    if (!section) return

    const productForm =
      section.querySelector<ProductFormElement>('product-form')
    if (productForm) productForm.handleErrorMessage()
  }

  async renderProductInfo() {
    const sectionId = (this.dataset.originalSection ||
      this.dataset.section) as string
    const query = this.choiceQuery

    // Abort any in-flight render — rapid variant switching must not let an
    // older response land last and show the wrong price.
    this.#fetchController?.abort()
    this.#fetchController = new AbortController()

    try {
      const html = await this.#sectionCache.fetch(
        `${this.dataset.url}?${query}&section_id=${sectionId}`,
        this.#fetchController.signal
      )

      // The selection may have moved on while this response was in flight.
      if (this.choiceQuery !== query) return

      if (this.asksShopify) {
        this.readVariantFromHtml(html, sectionId)
        this.applyVariant()
        if (!this.currentVariant) return
      }

      this.updatePriceFromHtml(html, sectionId)
      this.updateSellingPlanFromHtml(html, sectionId)
      this.updateGalleryFromHtml(html, sectionId)
      this.updateAddButtonState()
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      captureException(e, { tags: { island: 'variant-selects' } })
    }
  }

  /** Shopify's answer lists the chosen variant, or nothing if there is none. */
  readVariantFromHtml(html: Document, sectionId: string) {
    const picker = must(
      html,
      `#ProductInfo-${sectionId} :is(variant-radios, variant-selects)`
    )
    this.variantData = JSON.parse(
      must(picker, '[type="application/json"]').textContent
    ) as VariantData[]
    this.updateMasterId()
    copyAvailability(this, picker)
  }

  /**
   * The price element carries no unique id (the Price block is shared with
   * product cards, where a per-section id would duplicate across the grid),
   * so both lookups scope a [data-product-price] hook to the section's
   * #ProductInfo container.
   */
  priceElement(root: Document, sectionId: string) {
    return root.querySelector<HTMLElement>(
      `#ProductInfo-${sectionId} [data-product-price]`
    )
  }

  updatePriceFromHtml(html: Document, sectionId: string) {
    const source = this.priceElement(html, sectionId)
    const destination = this.priceElement(
      document,
      this.dataset.section as string
    )
    if (source && destination) {
      destination.innerHTML = source.innerHTML
      destination.classList.remove('invisible')
    }
  }

  updateSellingPlanFromHtml(html: Document, sectionId: string) {
    const source = html.getElementById(`selling-plan-picker-${sectionId}`)
    const destination = document.getElementById(
      `selling-plan-picker-${this.dataset.section}`
    )
    if (source && destination) {
      destination.innerHTML = source.innerHTML
    }
  }

  updateGalleryFromHtml(html: Document, sectionId: string) {
    const source = html.querySelector(
      `#MainProduct-${sectionId} [data-product-gallery]`
    )
    const destination = document.querySelector(
      `#MainProduct-${this.dataset.section} [data-product-gallery]`
    )
    if (!source || !destination) return
    // Loaded with the first choice, and only on products with a gallery.
    void import('@/lib/product-gallery').then(({ syncGallery }) => {
      syncGallery(destination, source)
    })
  }

  updateAddButtonState() {
    this.toggleAddButton(
      !this.currentVariant!.available,
      window.variantStrings.soldOut
    )
  }

  toggleAddButton(disable = true, text?: string) {
    const productForm = document.getElementById(
      `product-form-${this.dataset.section}`
    )
    if (!productForm) return
    const addButton = productForm.querySelector('[name="add"]')
    const addButtonText = productForm.querySelector<HTMLElement>(
      '[name="add"] > span'
    )
    if (!addButton || !addButtonText) return

    if (disable) {
      addButton.setAttribute('disabled', 'disabled')
      if (text) addButtonText.textContent = text
    } else {
      addButton.removeAttribute('disabled')
      addButtonText.textContent = window.variantStrings.addToCart
    }
  }

  setUnavailable() {
    this.toggleAddButton(true, window.variantStrings.unavailable)
    this.priceElement(document, this.dataset.section as string)?.classList.add(
      'invisible'
    )
  }

  getVariantData(): VariantData[] {
    this.variantData =
      this.variantData ||
      (JSON.parse(
        must<HTMLScriptElement>(this, '[type="application/json"]').textContent
      ) as VariantData[])
    return this.variantData
  }
}

window.customElements.define('variant-selects', VariantSelects)

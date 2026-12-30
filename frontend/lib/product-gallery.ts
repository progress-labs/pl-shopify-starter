/**
 * @file Keeps the product gallery in step with the chosen variant.
 *
 * Liquid decides the order (blocks/product-media-gallery.liquid puts the
 * chosen variant's photo first, unless the block's setting is off). This
 * applies the order of a freshly rendered gallery to the one on the page by
 * moving its items, so pictures that have loaded stay and a video that isn't
 * moved keeps playing.
 */

const item = '[data-media-id]'

/**
 * @param gallery - the gallery on the page
 * @param rendered - the same gallery, rendered for the chosen variant
 */
export function syncGallery(gallery: Element, rendered: Element) {
  const live = new Map(
    [...gallery.querySelectorAll<HTMLElement>(item)].map((el) => [
      el.dataset.mediaId,
      el
    ])
  )
  const order = [...rendered.querySelectorAll<HTMLElement>(item)]
  const first = gallery.querySelector(item)

  order.forEach((source, index) => {
    const el = live.get(source.dataset.mediaId)
    if (!el) return
    const current = gallery.children[index]
    if (current !== el) gallery.insertBefore(el, current)

    // An item's size on the page depends on its place in the grid.
    el.className = source.className
    const { vtProduct } = source.dataset
    if (vtProduct) el.dataset.vtProduct = vtProduct
    else delete el.dataset.vtProduct
    const sizes = source.querySelector('img')?.sizes
    const image = el.querySelector('img')
    if (sizes && image && image.sizes !== sizes) image.sizes = sizes
  })

  // On phones the gallery is a strip: go back to its start to show the photo.
  if (gallery.querySelector(item) !== first) gallery.scrollTo?.({ left: 0 })
}

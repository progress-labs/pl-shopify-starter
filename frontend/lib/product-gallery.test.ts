import { describe, it, expect, afterEach, vi } from 'vitest'
import { syncGallery } from './product-gallery'

const gallery = (ids: string[]) => {
  const el = document.createElement('div')
  el.innerHTML = ids
    .map(
      (id, i) =>
        `<div data-media-id="${id}" class="place-${i}"${i === 0 ? ' data-vt-product="shirt"' : ''}><img sizes="${i === 0 ? '60vw' : '30vw'}"></div>`
    )
    .join('')
  document.body.append(el)
  return el
}
const ids = (el: Element) =>
  [...el.children].map((child) => (child as HTMLElement).dataset.mediaId)

describe('syncGallery', () => {
  afterEach(() => document.body.replaceChildren())

  it("moves the variant's photo first and gives items their new place", () => {
    const live = gallery(['1', '2', '3'])
    const photo = live.children[2]
    const scrollTo = vi.fn()
    live.scrollTo = scrollTo

    syncGallery(live, gallery(['3', '1', '2']))

    expect(ids(live)).toEqual(['3', '1', '2'])
    expect(live.children[0]).toBe(photo)
    expect([...live.children].map((c) => c.className)).toEqual([
      'place-0',
      'place-1',
      'place-2'
    ])
    expect(live.querySelectorAll('[data-vt-product]')).toHaveLength(1)
    expect(photo.querySelector('img')!.sizes).toBe('60vw')
    expect(scrollTo).toHaveBeenCalledWith({ left: 0 })
  })

  it('leaves the gallery and its scroll alone when the order is the same', () => {
    const live = gallery(['1', '2'])
    const scrollTo = vi.fn()
    live.scrollTo = scrollTo
    const insert = vi.spyOn(live, 'insertBefore')

    syncGallery(live, gallery(['1', '2']))

    expect(insert).not.toHaveBeenCalled()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('ignores media the page does not have', () => {
    const live = gallery(['1', '2'])
    syncGallery(live, gallery(['9', '2', '1']))
    expect(ids(live).sort()).toEqual(['1', '2'])
  })
})

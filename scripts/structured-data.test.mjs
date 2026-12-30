import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { Liquid } from 'liquidjs'

// Renders the structured data snippets with stand-in store data and parses the
// result: a stray comma makes Google drop the whole block without a word.
// liquidjs isn't Shopify's Liquid, so filters only Shopify has are stubbed.
const engine = new Liquid()
engine.registerFilter('image_url', (image, [, width]) => {
  return `//cdn.test/${image.src}?width=${width}`
})
engine.registerFilter('t', (key) => key)

function render(snippet, data) {
  const source = readFileSync(`snippets/${snippet}.liquid`, 'utf8')
    .replace(/{%-? doc -?%}[\s\S]*?{%-? enddoc -?%}/, '')
    // Ruby's %:z (+01:00) is unknown to liquidjs.
    .replaceAll('%:z', '%z')
  const html = engine.parseAndRenderSync(source, {
    request: { origin: 'https://shop.test', page_type: 'product' },
    routes: { root_url: '/' },
    cart: { currency: { iso_code: 'USD' } },
    settings: {},
    shop,
    ...data
  })
  const blocks = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
    )
  ]
  expect(blocks).toHaveLength(1)
  return JSON.parse(blocks[0][1])
}

const shop = {
  name: 'Test "Quoted" Shop',
  secure_url: 'https://shop.test',
  brand: { metafields: { social_links: {} } }
}

const variant = {
  id: 1,
  title: 'Red / 1 Pack',
  options: ['Red', '1 Pack'],
  price: 1999,
  available: true
}

const product = {
  id: 10,
  title: 'Tea "Loose"',
  url: '/products/tea',
  description: '<p>Black &amp; green.</p><p>Organic.</p>',
  vendor: 'Acme',
  type: 'Tea',
  options: ['Title'],
  images: [{ src: 'a.jpg' }, { src: 'b.jpg' }],
  featured_image: { src: 'a.jpg' },
  variants: [{ ...variant, title: 'Default Title', options: ['x'] }],
  metafields: {
    reviews: {
      rating: { value: { rating: 4.5, scale_min: 1, scale_max: 5 } },
      rating_count: { value: 12 }
    }
  }
}
const canonical_url = 'https://shop.test/products/tea'

describe('product-data', () => {
  it('describes a product with one variant as a Product with one Offer', () => {
    const data = render('product-data', { product, canonical_url })
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Tea "Loose"',
      description: 'Black & green. Organic.',
      brand: { '@type': 'Brand', name: 'Acme' },
      category: 'Tea',
      url: canonical_url,
      image: [
        'https://cdn.test/a.jpg?width=1920',
        'https://cdn.test/b.jpg?width=1920'
      ],
      offers: {
        '@type': 'Offer',
        url: canonical_url,
        price: 19.99,
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock'
      }
    })
  })

  it('describes several variants as a ProductGroup', () => {
    const data = render('product-data', {
      canonical_url,
      product: {
        ...product,
        options: ['Colour', 'Pack'],
        variants: [
          {
            ...variant,
            sku: 'T-1',
            barcode: '012345678905',
            compare_at_price: 2500,
            featured_image: { src: 'red.jpg' }
          },
          { ...variant, id: 2, barcode: 'INTERNAL-1', available: false }
        ]
      }
    })
    expect(data['@type']).toBe('ProductGroup')
    expect(data.productGroupID).toBe('10')
    expect(data.variesBy).toEqual(['https://schema.org/color'])

    const [first, second] = data.hasVariant
    expect(first).toMatchObject({
      name: 'Tea "Loose" - Red / 1 Pack',
      url: `${canonical_url}?variant=1`,
      image: 'https://cdn.test/red.jpg?width=1920',
      sku: 'T-1',
      gtin12: '012345678905',
      color: 'Red'
    })
    expect(first.offers.price).toBe(19.99)
    expect(first.offers.priceSpecification).toMatchObject({
      priceType: 'https://schema.org/StrikethroughPrice',
      price: 25
    })
    expect(second.sku).toBe('2')
    expect(second.image).toBe('https://cdn.test/a.jpg?width=1920')
    expect(Object.keys(second).join()).not.toContain('gtin')
    expect(second.offers.availability).toBe('https://schema.org/OutOfStock')
    expect(second.offers).not.toHaveProperty('priceSpecification')
  })

  it('stays valid for a product with nothing filled in', () => {
    const data = render('product-data', {
      canonical_url,
      product: { id: 1, title: 'Bare', url: '/products/bare', options: [], images: [], variants: [variant], metafields: {} } // prettier-ignore
    })
    expect(data.name).toBe('Bare')
    expect(data).not.toHaveProperty('brand')
    expect(data).not.toHaveProperty('image')
  })

  it('adds ratings only when the setting is on', () => {
    const off = render('product-data', { product, canonical_url })
    expect(off).not.toHaveProperty('aggregateRating')
    const on = render('product-data', {
      product,
      canonical_url,
      settings: { seo_product_ratings: true }
    })
    expect(on.aggregateRating).toMatchObject({
      ratingValue: 4.5,
      ratingCount: 12
    })
  })
})

describe('article-data', () => {
  const article = {
    title: 'How to "brew"',
    url: '/blogs/news/brew',
    author: 'Sam Lee',
    published_at: '2026-01-02T10:00:00Z',
    updated_at: '2026-02-03T10:00:00Z'
  }

  it('is valid with and without the optional fields', () => {
    const bare = render('article-data', { article })
    expect(bare.author).toEqual({ '@type': 'Person', name: 'Sam Lee' })
    expect(bare.dateModified).toMatch(/^2026-02-03T/)
    expect(bare).not.toHaveProperty('image')

    const full = render('article-data', {
      article: {
        ...article,
        author: shop.name,
        excerpt: '<p>Short.</p>',
        image: { src: 'brew.jpg' }
      },
      shop: { ...shop, brand: { ...shop.brand, logo: { src: 'logo.png' } } }
    })
    expect(full.author['@type']).toBe('Organization')
    expect(full.description).toBe('Short.')
    expect(full.publisher.logo).toBe('https://cdn.test/logo.png?width=600')
  })
})

describe('store-data', () => {
  it('is valid with and without the optional fields', () => {
    const [bare, site] = render('store-data', {})
    expect(bare).not.toHaveProperty('sameAs')
    expect(bare).not.toHaveProperty('hasMerchantReturnPolicy')
    expect(site).toMatchObject({ '@type': 'WebSite', name: shop.name })

    const [full] = render('store-data', {
      shop: {
        ...shop,
        refund_policy: { body: 'x', url: '/policies/refund-policy' },
        brand: {
          short_description: 'We sell tea.',
          metafields: {
            social_links: {
              instagram: { value: 'https://instagram.com/a' },
              youtube: { value: 'https://youtube.com/a' }
            }
          }
        }
      }
    })
    expect(full.sameAs).toEqual([
      'https://instagram.com/a',
      'https://youtube.com/a'
    ])
    expect(full.hasMerchantReturnPolicy.merchantReturnLink).toBe(
      'https://shop.test/policies/refund-policy'
    )
  })
})

describe('breadcrumb-data', () => {
  it('is valid with and without a parent', () => {
    const alone = render('breadcrumb-data', { product, canonical_url })
    expect(alone.itemListElement).toHaveLength(2)
    const nested = render('breadcrumb-data', {
      product,
      canonical_url,
      collection: { title: 'Teas', url: '/collections/teas' }
    })
    expect(nested.itemListElement.map((i) => i.position)).toEqual([1, 2, 3])
  })
})

describe('page headings', () => {
  // The home page's h1 is the logo; the password page's is in its header.
  const elsewhere = ['index.json', 'password.json']

  it('gives every JSON template exactly one h1', () => {
    const counts = readdirSync('templates')
      .filter((f) => f.endsWith('.json') && !elsewhere.includes(f))
      .map((f) => {
        const source = readFileSync(`templates/${f}`, 'utf8')
        const h1s = source.match(/"heading_(level|tag)": "h1"/g) ?? []
        return [f, h1s.length]
      })
    expect(counts.filter(([, count]) => count !== 1)).toEqual([])
  })
})

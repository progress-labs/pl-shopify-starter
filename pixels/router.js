/* global analytics, api, browser, init */
/**
 * Router pixel: puts store events in one format and sends them to vendors.
 *
 * This is a Shopify custom pixel, not theme code. Shopify runs it in its own
 * sandbox on every page. Paste this whole file into the store's admin under
 * Settings > Customer events > Add custom pixel, and fill in CONFIG there.
 * Never commit a store's IDs to this repo. docs/event-tracking.md has the steps.
 *
 * One rule prevents double counting: each event reaches each vendor from one
 * sender. If the store runs a vendor's own app, don't route events here that
 * the app already sends.
 */
const CONFIG = {
  // true: print what would be sent to the browser console and send nothing.
  testMode: true,
  klaviyo: {
    // The six-character public API key (site ID). Never a private key.
    publicKey: ''
  }
}

/** Which vendors get each event, and what the event is called there. */
const ROUTES = {
  'pl:cart_drawer_opened': { klaviyo: 'Cart Drawer Opened' }
}

const KLAVIYO_REVISION = '2026-10-15'

let consent = init.customerPrivacy
api.customerPrivacy.subscribe('visitorConsentCollected', (event) => {
  consent = event.customerPrivacy
})

const log = (...args) => {
  if (CONFIG.testMode) console.log('[router pixel]', ...args)
}

/** Shopify's event -> the shared format every vendor adapter reads. */
function normalize(event) {
  const { value, currency, ...properties } = event.customData ?? {}
  return {
    id: event.id,
    name: event.name,
    time: event.timestamp,
    url: event.context?.document?.location?.href,
    value,
    currency,
    properties
  }
}

/**
 * Who the shopper is, as Klaviyo's own script knows them. Its __kla_id cookie
 * is base64 JSON with `cid` (this browser) and, once identified,
 * `$exchange_id`. Null when Klaviyo has never seen this browser and nobody is
 * signed in: sending then would create a stray profile.
 */
async function klaviyoProfile() {
  let ids = {}
  try {
    const cookie = await browser.cookie.get('__kla_id')
    if (cookie) ids = JSON.parse(atob(decodeURIComponent(cookie)))
  } catch {
    // Missing or in a format we don't know: fall through to the email.
  }
  const email = init.data?.customer?.email
  const attributes = {
    ...(ids.$exchange_id && { _kx: ids.$exchange_id }),
    ...(ids.cid && { anonymous_id: ids.cid }),
    ...(email && { email })
  }
  return Object.keys(attributes).length > 0 ? attributes : null
}

/**
 * One adapter per vendor: `allowed` says whether the shopper agreed to it, and
 * `request` turns a normalized event into a web request, or null to skip.
 */
const VENDORS = {
  klaviyo: {
    allowed: () =>
      consent.analyticsProcessingAllowed &&
      consent.marketingAllowed &&
      consent.saleOfDataAllowed,
    // https://developers.klaviyo.com/en/reference/create_client_event
    async request(event, metric) {
      const profile = await klaviyoProfile()
      if (!profile) {
        log('Not sent: Klaviyo does not know this visitor yet.')
        return null
      }
      return {
        url: `https://a.klaviyo.com/client/events?company_id=${encodeURIComponent(CONFIG.klaviyo.publicKey)}`,
        headers: {
          'Content-Type': 'application/vnd.api+json',
          Accept: 'application/vnd.api+json',
          revision: KLAVIYO_REVISION
        },
        body: {
          data: {
            type: 'event',
            attributes: {
              properties: { ...event.properties, url: event.url },
              time: event.time,
              value: event.value,
              value_currency: event.currency,
              // Klaviyo keeps only the first event with the same ID.
              unique_id: event.id,
              metric: {
                data: { type: 'metric', attributes: { name: metric } }
              },
              profile: { data: { type: 'profile', attributes: profile } }
            }
          }
        }
      }
    }
  }
}

async function route(event) {
  const normalized = normalize(event)
  log('Received', normalized)

  for (const [vendor, vendorName] of Object.entries(ROUTES[event.name])) {
    const { allowed, request } = VENDORS[vendor]
    if (!allowed()) {
      log(`Not sent to ${vendor}: the shopper has not agreed to it.`)
      continue
    }
    try {
      const built = await request(normalized, vendorName)
      if (!built) continue
      if (CONFIG.testMode) {
        log(`Would send to ${vendor}`, built.body)
        continue
      }
      const response = await fetch(built.url, {
        method: 'POST',
        headers: built.headers,
        body: JSON.stringify(built.body),
        keepalive: true
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
    } catch (error) {
      // One vendor failing must not stop the others.
      console.error(`[router pixel] ${vendor} failed:`, error)
    }
  }
}

for (const name of Object.keys(ROUTES)) analytics.subscribe(name, route)
log('Ready. Test mode is on: nothing is sent.')

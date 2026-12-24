# Cart Drawer (Mini Cart)

The cart drawer is a slide-out panel that displays the customer's cart contents without navigating away from the current page. It opens from the right side of the viewport when a customer clicks the cart icon or adds a product to their cart.

## Architecture Overview

The cart drawer uses a component hierarchy of Web Components (custom elements) that communicate via a global event system and Shopify's Section Rendering API. Components are decoupled through cart events dispatched on the `document`, enabling other parts of the theme to react to cart changes without direct dependencies.

```
cart-drawer                    # Main drawer container, handles open/close
├── cart-drawer-items          # Manages cart line items and updates
│   ├── quantity-input         # +/- buttons for quantity changes
│   ├── cart-remove-button     # Remove item from cart
│   ├── cart-note              # Optional order note textarea
│   └── cart-gift-message      # Optional gift message textarea
└── cart-suggestions           # Optional suggested products
```

## File Structure

| File                                     | Purpose                                       |
| ---------------------------------------- | --------------------------------------------- |
| `snippets/cart-drawer.liquid`            | Main Liquid template with HTML structure      |
| `sections/cart-drawer.liquid`            | Section wrapper (renders the snippet)         |
| `sections/cart-suggestions.liquid`       | Picks and renders suggested products          |
| `frontend/lib/cart-events.ts`            | Global cart event helpers                     |
| `frontend/lib/cart-api.ts`               | Handles `cart:add` events, adds items to cart |
| `frontend/lib/cart-update.ts`            | Changes quantities, the note and attributes   |
| `frontend/lib/cart-drawer-loader.ts`     | Opens the drawer, loads its islands           |
| `frontend/islands/cart-drawer.ts`        | Drawer contents, backdrop click-to-close      |
| `frontend/islands/cart-drawer-items.ts`  | Cart updates, extends `cart-items.ts`         |
| `frontend/islands/cart-items.ts`         | Base class for cart item management           |
| `frontend/islands/quantity-input.ts`     | Quantity increment/decrement                  |
| `frontend/islands/cart-remove-button.ts` | Item removal                                  |
| `frontend/islands/cart-note.ts`          | Order note persistence                        |
| `frontend/islands/cart-gift-message.ts`  | Gift message persistence                      |
| `frontend/islands/cart-suggestions.ts`   | Fetches and adds suggested products           |

## Component Relationships

### cart-drawer

The outer container that controls drawer visibility and manages accessibility.

**Responsibilities:**

- Wraps a native `<dialog id="CartDrawer">` opened with `showModal()`, which gives focus containment, Escape-to-close and focus return for free
- Animates in and out with `@starting-style` (no `.active` class)
- Closes on backdrop click (`lib/dialog.ts`)
- Opens from `#cart-icon-bubble` in the header through `lib/cart-drawer-loader.ts`, before this island has loaded
- Listens for `cart:added` event to open and render new contents

**Key Methods:**

- `open()` - Opens the dialog; the browser returns focus to the opener on close
- `close()` - Closes the dialog
- `renderContents(detail)` - Re-renders drawer content from event detail
- `getSectionsToRender()` - Returns sections to fetch via Section Rendering API

### cart-drawer-items

Extends `cart-items` base class. Manages quantity changes and cart updates within the drawer context.

**Responsibilities:**

- Listens for `change` events on quantity inputs (debounced)
- Calls Shopify's `/cart/change.js` endpoint
- Re-renders affected sections using Section Rendering API
- Manages loading states during updates
- Updates live regions for screen reader announcements

### cart-items (Base Class)

Shared logic between drawer cart and full cart page. Located at `frontend/islands/cart-items.ts`.

**Key Methods:**

- `updateQuantity(line, quantity, name)` - Updates item quantity via API, dispatches `cart:updating`, `cart:updated`, `cart:removing`, `cart:removed` events
- `getSectionsToRender()` - Override in subclasses to specify which sections to re-render
- `enableLoading(line)` / `disableLoading()` - Toggle loading UI state

### Supporting Components

**quantity-input**: Wraps +/- buttons and input field. Dispatches `change` event when value changes.

**cart-remove-button**: Calls `cartItems.updateQuantity(index, 0)` to remove item.

**cart-note**: Persists note to `/cart/update.js` on textarea change, dispatches `cart:note-updated` event.

**cart-gift-message**: Saves the gift message as a cart attribute through `/cart/update.js` when the shopper leaves the field, dispatches `cart:attributes-updated` event.

**cart-suggestions**: Fetches `sections/cart-suggestions.liquid` when the drawer opens, dispatches `cart:add` from its Add buttons and moves focus to the added item.

## Data Flow

### Adding a Product (product-form.ts)

1. `product-form` intercepts form submit
2. Dispatches `cart:adding` event
3. POSTs to `/cart/add.js` with form data + sections to render
4. On success, dispatches `cart:added` event with cart data and sections
5. `cart-drawer` listens for `cart:added`, calls `renderContents()` and `open()`. If its island hasn't loaded yet, `lib/cart-drawer-loader.ts` waits for it and does the same; the download starts at `cart:adding`

### Updating Quantity

1. User clicks +/- or edits quantity input
2. `quantity-input` dispatches `change` event
3. `cart-drawer-items` receives event (debounced 300ms)
4. Dispatches `cart:updating` event (and `cart:removing` if quantity is 0)
5. `updateQuantity()` POSTs to `/cart/change.js`
6. Response includes re-rendered section HTML
7. DOM is updated, focus is managed, loading state removed
8. Dispatches `cart:updated` event (and `cart:removed` if item was removed)

### Coming Back to a Page

The browser can restore a page from memory when the shopper presses Back, with the cart as it was when they left. `refreshCartOnReturn()` in `lib/standard-actions.ts` listens for that (`pageshow` with `persisted`) and re-renders the cart sections with one Section Rendering request. A normal page load sends no extra request.

## Theme Settings

Cart behavior is controlled via theme settings in `config/settings_schema.json`:

| Setting                       | Values           | Description                                                    |
| ----------------------------- | ---------------- | -------------------------------------------------------------- |
| `cart_type`                   | `drawer`, `page` | Whether to use drawer or redirect to cart page                 |
| `show_cart_note`              | `true/false`     | Display order note textarea in drawer                          |
| `show_gift_message`           | `true/false`     | Show the gift message field in the drawer and on the cart page |
| `show_shipping_bar`           | `true/false`     | Show the free shipping bar in the drawer and on the cart page  |
| `free_shipping_threshold`     | number           | Amount for free shipping, in the store's currency              |
| `show_cart_suggestions`       | `true/false`     | Suggest products in the drawer                                 |
| `cart_suggestions_collection` | collection       | Fills the places complementary products leave empty            |
| `cart_suggestions_limit`      | 1 to 6           | How many products to suggest                                   |

The drawer only renders when `settings.cart_type == 'drawer'` (see `layout/theme.liquid`).

### Free shipping bar

`snippets/shipping-bar.liquid` compares the cart total after discounts with an amount. It needs no JavaScript: it sits inside the parts of the drawer and the cart page that already re-render after each update. It displays the offer only. The free shipping rate or discount is set up in Shopify, so change both together.

The amount comes from the first of these that applies, and the bar hides when neither does:

1. **The shopper's market:** a `custom.free_shipping_threshold` metafield on the market, type Money. Stores that sell in one currency don't need it. Say in its description that it's compared with the cart total after discounts.
2. **The theme setting,** only when the shopper pays in the store's currency. A plain number has no currency, so anywhere else it could promise the wrong amount.

### Gift message

`snippets/cart-gift-message.liquid` saves to the cart attribute `Gift message`, which shows on the order in Shopify. It's separate from the cart note, so a store can use both. The attribute name isn't translated, because the store's team and any fulfillment app read it. The field is part of the cart form, so it also saves without JavaScript.

### Suggested products

`sections/cart-suggestions.liquid` picks up to `cart_suggestions_limit` products for the drawer: first the complementary products of each item in the cart (the `shopify--discovery--product_recommendation.complementary_products` metafield, set in Shopify's Search & Discovery app), then the fallback collection. It skips products already in the cart or sold out, and shows nothing when none are left.

A product with one variant gets an Add button. One with options, or sold only by subscription, links to its page.

The drawer only holds an empty `<cart-suggestions>` element, so pages don't carry product cards nobody has asked for. The island fetches the section when the drawer opens, in a request of its own because Shopify renders at most five sections per request. Its URL names the products in the cart, so a quantity change reuses the last response.

## Section Rendering

The cart drawer uses Shopify's [Section Rendering API](https://shopify.dev/docs/api/ajax/reference/cart#bundled-section-rendering) to efficiently update only the changed parts of the page.

Sections rendered on cart update:

- `cart-drawer` - The drawer contents
- `cart-icon-bubble` - Header cart icon with item count

## Hydration

The drawer's JavaScript loads on first use, so pages where nobody opens the cart never download it. `lib/cart-drawer-loader.ts`, part of the entry script, starts the download when the shopper points at, focuses or presses the cart icon, or adds something to the cart. It opens the `<dialog>` straight away, because Liquid has already rendered the contents.

`cart-drawer` uses `client:interaction`. The islands inside it use `client:visible`: nothing in a closed `<dialog>` is visible, so they load when it opens.

## Accessibility Features

- Native modal `<dialog>`: focus containment, Escape to close and focus return come from the browser
- `aria-label` on the dialog
- Screen reader live regions for cart updates
- Keyboard-accessible quantity controls

## Global Cart Events

Cart components dispatch events on the `document` to enable loose coupling. Any component or script can listen for these events to react to cart changes.

### Event Reference

**Action Events (dispatch these to trigger cart actions):**

| Event      | Purpose          | Detail Payload                                          |
| ---------- | ---------------- | ------------------------------------------------------- |
| `cart:add` | Add item to cart | `{ variantId, quantity?, properties?, sellingPlanId? }` |

**Lifecycle Events (listen to these to react to cart changes):**

| Event                     | When Fired                  | Detail Payload                            |
| ------------------------- | --------------------------- | ----------------------------------------- |
| `cart:adding`             | Before add-to-cart API call | `{ variantId, quantity, form? }`          |
| `cart:added`              | After successful add        | `{ variantId, quantity, cart, sections }` |
| `cart:updating`           | Before quantity change      | `{ line, quantity }`                      |
| `cart:updated`            | After successful update     | `{ cart, sections }`                      |
| `cart:removing`           | Before item removal         | `{ line }`                                |
| `cart:removed`            | After item removed          | `{ line, cart, sections }`                |
| `cart:note-updated`       | After note saved            | `{ note, cart }`                          |
| `cart:attributes-updated` | After cart attributes saved | `{ attributes, cart }`                    |
| `cart:error`              | On any cart API error       | `{ error, action }`                       |

### Listening to Events

```javascript
// Using the helper
import { onCartEvent } from '@/lib/cart-events'

onCartEvent('added', ({ cart }) => {
  console.log(`Cart now has ${cart.item_count} items`)
})

// Or using native API
document.addEventListener('cart:added', (event) => {
  console.log(event.detail.cart)
})
```

### Adding Items to Cart

Any component can add items to the cart by dispatching a `cart:add` event:

```javascript
import { dispatchCartEvent } from '@/lib/cart-events'

// Simple add
dispatchCartEvent('add', {
  variantId: '12345',
  quantity: 1
})

// With line item properties
dispatchCartEvent('add', {
  variantId: '12345',
  quantity: 1,
  properties: {
    'Gift wrap': 'Yes',
    'Gift message': 'Happy birthday!'
  }
})

// With selling plan (subscriptions)
dispatchCartEvent('add', {
  variantId: '12345',
  quantity: 1,
  sellingPlanId: '123456789'
})
```

The cart API listener (`frontend/lib/cart-api.ts`) handles the request and dispatches `cart:adding`, `cart:added`, or `cart:error` events automatically.

## Extending the Cart Drawer

To add new functionality:

1. **Listen to cart events**: Use `onCartEvent()` to react to cart changes without modifying existing components
2. **New island component**: Create in `frontend/islands/`, extend `HTMLElement`, use the `client:visible` directive
3. **Modify sections to render**: Override `getSectionsToRender()` in `cart-drawer-items.ts` if you need additional sections updated
4. **Add Liquid markup**: Edit `snippets/cart-drawer.liquid` for structural changes
5. **New settings**: Add to the "Cart" section in `config/settings_schema.json`

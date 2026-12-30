# Event tracking

**Prototype.** It covers one event (the cart drawer opening) and one vendor (Klaviyo).

Two parts work together, and both are off until a store turns them on:

1. **The theme** publishes what Shopify doesn't track itself, once the shopper allows analytics (`frontend/lib/tracking.ts`).
2. **The router pixel** receives those events, puts them in one format and sends them to each vendor (`pixels/router.js`). It's a Shopify custom pixel: a person pastes it into the store's admin.

## Set up a store

1. In the Shopify admin, open **Settings > Customer events** and click **Add custom pixel**. Name it `Event router`.
2. Under **Customer privacy**, keep **Permission** on Required with Marketing and Analytics selected, and leave **Data sale** as it is.
3. Replace everything in the **Code** window with `pixels/router.js`. Put the store's Klaviyo public API key between the quotes after `publicKey`. Leave `testMode` as `true`.
4. Click **Save**, then **Connect pixel**.
5. In the theme editor, open **Theme settings > Event tracking**, turn on **Send extra store events to pixels** and save.
6. Klaviyo must know the visitor. Turn on Klaviyo's app embed (**Theme settings > App embeds**), or test while signed in to a customer account.

## Check it

1. Open the store outside the theme editor, accept cookies if asked, and open the browser console.
2. Open the cart drawer. Look for `[router pixel] Would send to klaviyo`, once per opening.
3. Change `testMode` to `false` in the pixel, save, and open the drawer again.
4. In Klaviyo, find the profile and look for **Cart Drawer Opened**.

To stop tracking, turn off the theme setting or disconnect the pixel.

## Add an event

1. Check that neither [Shopify](https://shopify.dev/docs/api/web-pixels-api/standard-events) nor the vendor's own app already sends it. Each event reaches each vendor from one sender only.
2. Add its data to `TrackingEventMap` in `frontend/lib/tracking.ts` and publish it from `initTracking`.
3. Add it to `ROUTES` in `pixels/router.js` with the name each vendor should show.
4. Paste the new router into every store that uses it. Custom pixels don't update with the theme.

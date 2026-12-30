# Rebuilding a client's theme

The order of work for moving a client's existing Shopify store onto this starter. Copy the checklist into the project's working doc and tick it off there.

- [client-questions.md](client-questions.md): what to ask before starting, and what to ask the client
- [section-plan.md](section-plan.md): the table to agree before porting any section
- [review.md](review.md): what "finished" means, and how a page or feature gets approved

This starter is public. Filled-in copies, client names, store addresses, theme ids and screenshots never go in it. Keep them in a shared doc, or in the client's own private repo's issues and pull requests.

## Rules for the whole project

- **Ask until it's clear.** If an answer would change what gets built, ask before building it. Keep going on work that doesn't depend on the answer.
- **The live store is read-only.** Don't edit its theme, products or settings, and never publish a theme. A person publishes.
- **Don't send test data to the client's real accounts.** Block email, review and tracking hosts in tests, and leave real form submissions to a person.
- **Load live pages slowly**, one every few seconds. Stores limit fast visitors, and bulk loading can trigger the bot check. Don't work around it.
- **Anything a second client would need goes back into the starter**, in its own pull request, with nothing in it that identifies the client.

## The checklist

### 1. Gather what we have

Start with whatever exists. It decides how sure we can be.

- [ ] Ask the [intake questions](client-questions.md#1-intake-ask-these-first)
- [ ] Collect the sources, best first:

| Source         | What it gives us                                                  | What it can't tell us                                                              |
| :------------- | :---------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Theme code     | Every feature, including ones only members or some countries see  | What apps add in the browser. Whether it matches live                              |
| Shopify access | The live theme, products, menus, custom fields and installed apps | Why things are the way they are                                                    |
| Design files   | The target look, and often motion                                 | Which wins where designs and live disagree: agree that in step 5                   |
| Website only   | What a visitor sees, and most apps from the page source           | Theme settings, hidden features, discount and member logic. Ask for a theme export |

- [ ] Check the code is the theme that is live now. Local copies can be a year behind
- [ ] Confirm access to the storefront and its app hosts, or app sections will be missing from what you see without any warning
- [ ] Get a member login for a person to test with, if the store has accounts

### 2. List every feature

- [ ] Run the `theme-audit` skill on the live theme
- [ ] List **every** feature, not the main ones: sections, snippets, scripts, alternate templates, apps, app embeds, script tags, tracking events, and behavior driven by tags or custom fields. Map every theme file to a feature, or to "not used"
- [ ] Mark each one: used on live, available but unused, or broken on live
- [ ] If there was only a website to look at, label the list "seen from outside" and ask the client to fill the gaps
- [ ] Keep the list for the whole project. Each row ends as built, replaced, or dropped with a reason

### 3. Ask the client questions

- [ ] Send the [questions that affect the build](client-questions.md#2-questions-for-the-client) first
- [ ] Collect new ones as you work and send them in batches. More than one round is normal
- [ ] Report bugs found on live, as questions when they could be deliberate. An experiment can look like a bug

### 4. Agree the section and content plan

- [ ] Fill in the [section plan](section-plan.md) for every section live uses: keep, improve, merge or drop
- [ ] Agree the settings to add or remove, so content is easier to edit than it is today
- [ ] Outline the content someone has to move or rewrite, and who does it. Show the client this part
- [ ] Agree the plan before porting any section

### 5. Agree the rules and brand direction

- [ ] Decide which source wins when live, code and designs disagree, for look, content order, logo and wording separately
- [ ] List what we change on purpose, and what is out of scope
- [ ] Collect what the brand already has: motion in the designs, hover states, fonts, colors, icons, illustrations, phrases
- [ ] Agree the feel in one line, such as "playful"
- [ ] Agree the [review process](review.md): who reviews, where feedback goes, and whether approved code can merge to the preview without asking each time

### 6. Set up the repo and preview theme

- [ ] Create a **private** repo from this template: `gh api repos/<owner>/<starter>/generate -f owner=<owner> -f name=<name> -F private=true`. If your access can't create repos, ask a person for an empty private one and push the starter to it
- [ ] Follow [Connecting a store](../../README.md#connecting-a-store). A person connects `production-build` as a new, **unpublished** theme
- [ ] Merge one small change and see it on the preview (`?preview_theme_id=<id>` on the store's own address)
- [ ] Put the brand basics in the theme settings and tokens now: colors, type, spacing, buttons, and one standard speed and easing for motion

### 7. Build the shared parts, home and one product page

- [ ] Header, menus, footer and cart drawer
- [ ] Home page
- [ ] The product page that sells most, with a real add to cart
- [ ] **Stop for [review](review.md).** Other pages wait, because they reuse these parts

### 8. Add apps and tracking

App scripts can change layouts and even what goes into the cart, so don't leave them for the end.

- [ ] Add each app the client keeps, following [conventions: Apps](../conventions.md#apps)
- [ ] Match app widgets to the brand
- [ ] Send the tracking events the client's emails and tags use, once each. Check what the app already sends before adding one to the theme
- [ ] Test one-time and subscription purchases in a real cart with the app scripts loaded
- [ ] Repeat the review for pages the apps changed

### 9. Build the other templates

- [ ] Order them by the client's top pages. Without those numbers: what the main menu and home page link to, then how many sitemap pages use each template, then what makes money
- [ ] Usual order: collections, products, cart and search, then content pages, then articles
- [ ] Work in small batches, and take each through [review](review.md) before it piles up
- [ ] Include every alternate template a live page uses

### 10. Polish and animate

Part of every build. It comes after pages match, so a deliberate change can't be confused with a mistake.

- [ ] Make one demo page with about ten working ideas drawn from the brand, not generic effects, and have the project lead pick
- [ ] Build the picks in one pass, starting with what shoppers use most: add to cart, menus, cart drawer, buttons, product cards
- [ ] Go page by page: spacing, type sizes, image crops, empty, error and loading states, app widgets
- [ ] Respect reduced motion, stay inside the size budgets, and give each effect a theme setting to turn it off
- [ ] Get the client's OK on any wording or brand touch we made up

### 11. Review everything against live

- [ ] Compare every template with live on desktop and phone, in the review log
- [ ] Go through the feature list from step 2. No row is left without an answer
- [ ] Have a person test what automation can't: member sign-in, forms, gift cards, checkout, real discounts
- [ ] Compare speed, SEO and accessibility with live
- [ ] Get the client's approval ([review: the client's review](review.md#5-the-clients-review))

### 12. Launch

This step is a plan. Update it after the first launch that follows it.

- [ ] Copy over content the client changed on live since the build started
- [ ] Turn on the app embeds, and compare them one by one with live's
- [ ] Add the menus and custom field definitions the theme needs
- [ ] Check customer accounts: moving off legacy accounts changes how shoppers sign in and can affect subscription portals. Tell the client first
- [ ] Rerun speed, SEO and accessibility checks on the final preview
- [ ] Agree the launch time and who is watching
- [ ] A person publishes. Keep the old theme, ready to publish again
- [ ] Place a real order and confirm it, its emails and its tracking events
- [ ] Watch errors, orders and Search Console for the first days
- [ ] Write down what this project taught us, and update these files

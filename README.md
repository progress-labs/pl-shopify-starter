# Hydrogen Theme

[![Build status](https://github.com/montalvomiguelo/hydrogen-theme/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/montalvomiguelo/hydrogen-theme/actions/workflows/ci.yml?query=branch%3Amain)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/montalvomiguelo/hydrogen-theme/blob/main/LICENSE.md)

A port of Hydrogen's default template to Shopify OS 2.0.

![pika-1697163139924-1x](https://github.com/montalvomiguelo/hydrogen-theme/assets/5134470/d92f6135-62d8-4a7d-a612-c812c6652da1)

## 🔨 Requirements

- [Node.js (latest LTS version)](https://nodejs.org/en/)
- [npm](https://www.npmjs.com/) (included with Node.js)
- [Shopify CLI](https://shopify.dev/themes/tools/cli)

## 🚀 Project Structure

This theme leverages the [default Shopify theme folder structure](https://shopify.dev/themes/tools/github#repository-structure) and introduces the following directories, some of which have special behaviors.

```bash
└── hydrogen-theme
    └── frontend
        ├── entrypoints
        ├── islands
        ├── lib
        └── styles
```

| Subdirectory  | Description                           |
| :------------ | :------------------------------------ |
| `entrypoints` | The entry points for your theme       |
| `islands`     | The interactive islands in your theme |
| `lib`         | Theme specific libraries              |
| `styles`      | The styles of your theme              |

## 📐 Conventions

How we build sections, blocks, islands and styles (schema, translations, typed events, Tailwind tokens, performance rules, and what to check before a PR) is written up once in [docs/conventions.md](docs/conventions.md). Read it before adding to the theme.

For the people who edit the store (no code), [docs/partner-guide.md](docs/partner-guide.md) covers brand settings, colors, sections, images, templates and apps. Keep it current when you change what editors see.

To move a client's existing store onto this starter, follow [docs/client-rebuild/](docs/client-rebuild/README.md): twelve steps from the first questions to launch, with templates for the client questions, the section plan and reviews.

## 🧞 Commands

| Command          | Action                                                                            |
| :--------------- | :-------------------------------------------------------------------------------- |
| `npm install`    | Installs dependencies                                                             |
| `npm run dev`    | Launch the Shopify and Vite servers in parallel (store from `shopify.theme.toml`) |
| `npm run build`  | Typecheck, test, and bundle assets                                                |
| `npm run deploy` | Lint, build, and push to Shopify (`development` environment, `--nodelete`)        |
| `npm run check`  | Everything CI checks before a PR: types, tests, lint, format, Theme Check         |

<a id="connecting-a-store"></a>

## 🛍️ Connecting a store

Connect stores to the **`production-build`** branch, never to `main`. Built assets (`assets/*.min.*`, `snippets/vite-tag.liquid`, `snippets/island-preload.liquid`) are gitignored. On every merge to `main`, CI builds the theme and commits it to `production-build`, so a theme connected to `main` has no CSS or JS. How the branch and the sync work: [docs/conventions.md#built-assets](docs/conventions.md#built-assets).

Once per repo:

1. In GitHub, turn on **Settings > Actions > General > Allow GitHub Actions to create and approve pull requests**. The Theme editor sync workflow needs it to open its PR.
2. Merge a PR to `main`. CI creates `production-build` on the first merge.

For each store:

1. In Shopify admin, go to **Online Store > Themes > Add theme > Connect from GitHub**, pick this repo and the **`production-build`** branch. Shopify adds it as a new theme. An existing theme can't be switched to another branch.
2. If the store's current theme has editor content (settings, templates, section groups) that isn't on `main`, copy it over.
3. Preview the new theme, then publish it. Disconnect or delete any theme still connected to `main`.

After that:

- Theme editor and code editor changes in Shopify are committed to `production-build`, and CI opens a **Sync theme edits from Shopify** PR into `main`. Merge it promptly.
- Never commit to `production-build` by hand, and never commit build output to a PR.
- For local work, `npm run dev` and `npm run deploy` push to the development theme named in `shopify.theme.toml`, not through GitHub.

To let the store hide single products or collections from Google, add the switch once per store: **Settings > Custom data > Products > Add definition**, name it "Hide from Google", set the namespace and key to `custom.hide_from_google` and the type to **True or false**. Do the same under **Collections**. The switch then shows on every product and collection in the admin (`snippets/hide-from-google.liquid`).

### New sections

```sh
npm run new:section <name> [--island] [--block]
```

Scaffolds `sections/<name>.liquid` following [docs/conventions.md](docs/conventions.md): header comment, media through the `responsive-image` snippet (eager only for the first section on the page), grouped schema with a preset, and editor labels as translation keys in `locales/en.default.schema.json`.

- `--island` also writes `frontend/islands/<name>.ts` (a TypeScript island stub using `must()` with listener cleanup) and its Vitest test, `<name>.test.ts`. New islands ship with a test. The name needs a hyphen, since it is the custom element tag.
- `--block` also writes a theme block, `blocks/<name>-item.liquid`, which the section renders with `content_for 'blocks'`.

It never overwrites existing files. Add the section to a template, or add it in the theme editor.

## 🏝️ Hydration Directives

The following hydration strategies are available (borrowed from [Astro](https://docs.astro.build/en/concepts/islands/)).

| Directive            | Description                                                                                                                                       |
| :------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| `client:idle`        | Hydrate the component as soon as the main thread is [free](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestIdleCallback)           |
| `client:interaction` | Hydrate the component on the first hover, focus or touch inside it                                                                                |
| `client:visible`     | Hydrates the component as soon as the element [enters the viewport](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)   |
| `client:media`       | Hydrates the component as soon as the browser [matches the given media query](https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia) |

Usage:

```html
<my-component client:visible>This is an island.</my-component>
```

See [Islands](docs/conventions.md#islands) for when to write one and how.

## 🎛️ DialKit

[DialKit](https://github.com/joshpuckett/dialkit) (plain JavaScript build, `dialkit/vanilla`) gives a live panel for tuning design values on the page. Turn it on in **Theme settings → Developer tools → DialKit**:

- **Enable DialKit**: off by default. When off, no DialKit code is downloaded.
- **Only show in the theme editor**: on by default, so shoppers never see it. Turn it off to show the panel on theme previews and the live store too.
- **Panel position**: which corner the panel opens in.

The panel starts with a **Theme tokens** panel for colors and the type scale. Edits apply as inline CSS variables and are saved in the browser; copy the values you like into theme settings or `frontend/styles`.

Islands can add their own panels without importing DialKit, so it stays out of their chunks:

```ts
import { whenDialKit } from '@/lib/dialkit'

whenDialKit(({ createDialKit }) => {
  const dial = createDialKit('Product form', { gap: [16, 0, 48] })
  dial.subscribe((v) => this.style.setProperty('gap', `${v.gap}px`))
})
```

## 🗺️ Open tasks

**Waiting on a decision/credentials**

- [ ] Lighthouse CI — add `SHOP_ACCESS_TOKEN`/`SHOP_STORE`/`SHOP_PASSWORD`/`LHCI_GITHUB_APP_TOKEN` secrets, uncomment the job in `ci.yml`, add a `budget.json`
- [ ] Sentry sourcemap upload — wire `@sentry/vite-plugin` with org/project/auth token
- [ ] Preview & decide: cross-document View Transitions (`@view-transition { navigation: auto }`)

**Backlog**

- [ ] Manual screen-reader pass on Safari/Firefox for the cart drawer, header drawer and password dialogs
- [ ] Leak-regression tests (island `disconnectedCallback` cleanup); raise the global coverage floor as islands get tests
- [ ] Small fry: fill placeholder URLs in `settings_schema.json`; `initDisclosureWidgets` modernization

**Accepted trade-offs (documented, not planned)**

- Section Rendering API fetches a whole section per variant/cart update — kept for single-source-of-truth rendering; revisit only if cart latency matters on a real store
- Theme Check's parser is more lenient than the storefront parser — green check ≠ renders; CI build + preview testing cover the gap
- `ValidContentForArguments` disabled — the block architecture passes custom `content_for 'block'` params the runtime supports

## 🙇‍♂️ Thanks

We would like to specifically thank the following projects for the inspiration and help regarding the creation of hydrogen-theme:

- [vite-plugin-shopify](https://github.com/barrel/shopify-vite)
- [hydrogen](https://github.com/Shopify/hydrogen)
- [dawn](https://github.com/Shopify/dawn)
- [astro](https://github.com/withastro/astro)

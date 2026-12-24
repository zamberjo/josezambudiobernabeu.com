# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

A pnpm monorepo (`pnpm-workspace.yaml`: `apps/*`, `packages/*`). The project uses **pnpm**; there is
no npm lockfile, so `npm ci` will not work. Root scripts delegate to the packages:

```bash
pnpm dev                    # the site (apps/web), content from content/portfolio.json
pnpm build                  # static build into apps/web/build
pnpm check                  # tsc for packages/*, svelte-check for both apps
pnpm lint                   # prettier --check && eslint, whole repo
pnpm format                 # prettier --write
pnpm test                   # the site's Playwright suite; builds and previews on :3000 first
pnpm test:unit              # Vitest: domain, application, adapters
pnpm --filter web exec playwright test tests/page.spec.ts -g "blog reader"   # one test

pnpm db:start               # supabase start; this project uses ports 544xx
pnpm db:reset               # migrations + supabase/seeds/*.sql
pnpm test:db                # adapter integration tests against the local stack
pnpm build:local            # build the site from the local database
pnpm preview:content        # site dev server reading the backoffice's DB: preview before publishing
pnpm dev:local              # site dev server reading the local stack
pnpm backoffice             # the local editor on :5174 (needs apps/backoffice/.env)
pnpm --filter backoffice test   # backoffice e2e on :5184, local DB only; db:reset afterwards
pnpm content:seed           # content/portfolio.json → supabase/seeds/10_content.sql
pnpm content:export         # database → content/portfolio.json
pnpm db:types               # regenerate packages/adapters/src/supabase/database.types.ts
pnpm images:optimize        # PNG/JPEG in apps/web/static/assets/blog → responsive WebP set
pnpm images:check           # CI: fails on unoptimised PNG/JPEG over 200 KB
pnpm lighthouse             # Lighthouse CI on the production build (budgets: lighthouserc.cjs)
pnpm --filter web og:image  # re-render the default share card, static/assets/og.png
```

Deploy by hand: `CONTENT_SOURCE=supabase SUPABASE_URL=… SUPABASE_PUBLISHABLE_KEY=… pnpm build`, then
`npx -y firebase-tools deploy --only hosting` (`firebase.json` points at `apps/web/build`).

CI: `lint.yaml` runs on pull requests: lint, check and unit tests; the Playwright suite (its HTML
report is uploaded when it fails); and Lighthouse. `deploy.yaml` runs on push to `main`,
`workflow_dispatch` and `repository_dispatch: content-published` (the backoffice's Publish
button). It checks, runs the unit tests and the Playwright suite as a gate, builds, and deploys to
Firebase Hosting. Playwright always builds from the snapshot and its sample posts (`webServer.env` in
`apps/web/playwright.config.ts`), so the specs test the code whatever the content source. It builds
from Supabase when the `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` secrets exist, and from the
snapshot otherwise. It also needs `FIREBASE_SERVICE_ACCOUNT_JOSEZAMBUDIOBERNABEU`. PR previews
(`firebase-hosting-pull-request.yml`) always build from the snapshot. `renovate.yaml` runs
self-hosted Renovate on Thursdays at 17:07 Europe/Madrid with `renovate.json`, as a GitHub App
(`RENOVATE_APP_CLIENT_ID` variable, `RENOVATE_APP_PRIVATE_KEY` secret). The cron is its only
schedule: `renovate.json` sets no window, since a late start would fall outside it. Its
`at any time` for lock file maintenance is needed, because Renovate gives that task a window by
default. Patches come in a PR that merges itself, and so deploys, when CI passes; the other
updates wait for a review.

## Architecture

Hexagonal, in a monorepo; see `docs/adr/0005-…`. Dependencies point inward only:
`domain ← application ← adapters ← apps`.

- `packages/domain` holds no infrastructure. Valibot schemas are the single declaration of the
  model, and every type is `InferOutput` of one. The business rules sit on the schemas: a
  published post needs a date and a body in every language, and natural keys are unique. The
  reading time is derived from the word count at build time. It also
  has the `Result` type and the pure read-model selectors (`toPortfolioView`, `isReadable`, section
  order). `toPortfolioView` takes an injected `ArticleRenderer`, so it stays pure.
- `packages/application` holds the ports and the use cases. **Ports are function types**, not
  classes: `PortfolioReader`, `ContentQueries`/`ContentCommands` (reads and writes split),
  `PublishTrigger` and `SnapshotSink`. **Use cases are curried**, dependencies first
  (`saveEntry(commands)(collection, input)`), and validate untrusted input with the domain before
  any port sees it. Errors are `Result` values, never thrown.
- `packages/adapters` provides `json`, `supabase`, `github`, `memory`, `html`, `og`, `rss` and
  `images`. `html` is
  the build-time `ArticleRenderer` (sanitize-html allow-list, `<h2>` ids and outline). `og` is the build-time `ShareCardRenderer`: each post's 1200×630 card, laid out
  with satori and rasterised with resvg (native, so `vite.config.ts` keeps it and sharp out of
  the SSR bundle). The card route is `[[lang=lang]]/blog/[slug]/og.png/+server.ts`. In
  `supabase/codecs.ts`, the codecs are the anti-corruption layer (snake_case rows ↔
  domain), and generated DB types never leave this package. `src/contract.ts` is the shared
  store contract: the memory and Supabase stores both run it. Keep them in step.
- `apps/web` is fully prerendered (`adapter-static`, `prerender = true`), **once per language**:
  every page route sits under `src/routes/[[lang=lang]]/`, Spanish at the root and English under
  `/en` (the `lang` matcher accepts only the non-default languages, so `/es` is a 404). That gives
  the home page (`/`, `/en`), one page per readable post and language at `/blog/<slug>` and
  `/en/blog/<slug>` (from `entries()`, using `postPages`), `/sitemap.xml` (with `xhtml:link`
  hreflang alternates), the RSS feeds (`/rss.xml`, `/en/rss.xml`, built by
  `packages/adapters/src/rss`) and a `404.html` fallback. Its composition root,
  `src/lib/server/portfolio.ts`, runs in the server loads **at prerender time only**. It picks a
  reader by `CONTENT_SOURCE` (`json` by default, or `supabase`), and invalid content fails the
  build with field paths. While building, every page shares one read, so a build is one
  consistent snapshot; in dev each request reads again. The browser never gets an adapter or a
  key. Pages hand each section component its slice of the view by props, and components import
  types and pure helpers from `@jzb/domain`, never data modules.
- On the home page, a post card is a real link to `/blog/<slug>`. A plain click opens the reader
  `<dialog>` instead and moves the URL there with SvelteKit shallow routing (`goto` with `shallow`,
  `page.state.reader`); Esc, the back button and browser Back all close it and restore `/` (or
  `/en`). `Article.svelte` is the one article view, shared by the dialog and the post page.
  In the dialog, its index scrolls without a history entry and a neighbouring post replaces the
  current one, so the reader always owns exactly one entry.
  `Seo.svelte` writes each page's title, description, canonical, Open Graph/Twitter tags (with the
  post's own share card or the default card `static/assets/og.png` as the image) and JSON-LD
  (`Person` on home, `BlogPosting` on posts). Drafts never reach a build: `toPortfolioView` drops
  them unless called with `{ drafts: true }`, which the composition root passes only in dev, so
  `preview:content` shows them (their page with `noindex`). With no published post there is no
  Blog section, nav entry or RSS link.
- `apps/backoffice` is SvelteKit + adapter-node, local only. `hooks.server.ts` creates a
  cookie-backed Supabase client per request, so every write carries the editor's session and RLS
  decides. It never uses the secret key. `lib/server/services.ts` is its composition root. Forms
  are data: `lib/forms.ts` holds descriptors per collection and section, and `Field.svelte` has
  one branch per field kind. The whole value posts as one JSON `payload` and the server validates
  it with the domain schema.
- In `supabase/migrations`, the tables in `public` are the write model (RLS: public read, writes
  only for `public.admins`). The `security_invoker` views in `api` are the read model and the
  only contract the web builds from. Translations are `jsonb` checked by `is_localized()`. Post
  bodies are localized HTML too; `html_has_text()` backs the published-post rule. `reorder()`
  rewrites positions atomically.

The section numbers are a CSS counter (`.section` in `app.css`), so an optional section (today only
Blog) never leaves a gap like 01, 03, 04. A `Section` with `plain` is left out of the count. The nav
follows `SECTIONS` in `view.ts`, whatever order its links are stored in.

The design is the **Modernist** system from a Claude Design canvas: `--color-bg` off-white,
`--color-accent` red, Archivo at weights 400–900, square corners, 2px rules between sections.

The user's design rules apply to every new or changed screen, and win over the canvases:

1. No colored left borders
2. Delete extra text
3. Never nest modals
4. Write plain copy
5. Critique it, then delete more
6. Badges are for exceptions
7. No layout shift
8. Make the full row clickable
9. Study real apps
10. Use one skeleton
11. No glows or gradients
12. Emoji are not icons
13. No fake live dots
14. No eyebrow labels
15. Fix your scrollbar
16. Buttons name the action
17. Use fewer font sizes
18. Avoid unusual characters
19. Don't invent numbers
20. Reuse components

Contact means social links only: no email, form or CV.

The whole site follows a private Claude Design canvas, pages "Web: …":
https://claude.ai/artifact/TeWWgWYUp7f8arqECRWuUc. The brief and the screenshots it started from are
in https://claude.ai/artifact/3cqqA3aCRczqJSfw76Ggoh; update those artifacts instead of creating
others.

- One layout, `.frame`: a rail with the section's title and, beside it, the content. One breakpoint
  for the site (60rem) and one for posts (110rem), both container queries on `.site` and in rem, so
  a large text size falls back to one column. Prefer something that wraps by itself to a new
  breakpoint.
- Five type sizes, `--text-1` to `--text-5`. Do not add others. The word behind the first screen is
  artwork and has its own.
- `Row.svelte` is every list on the site: title on the left, text on the right, and the link covers
  the whole row. `Section.svelte` is every section.

### Where things live

- `apps/web/src/app.css` is the single source of design truth: the colours and fonts in a Tailwind v4
  `@theme`, element defaults in `@layer base` and the site's classes in `@layer components`, so a
  utility always wins. An unlayered rule would beat every utility.
- The language is in the URL. `apps/web/src/lib/i18n.svelte.ts` reads it from the route
  (`page.params.lang`), on the server while prerendering and in the browser alike. Every string
  is a `Localized` pair and `t()` picks one; the page does not duplicate markup per language.
  Build site paths with `localePath(lang, path)` from `@jzb/domain` (with `langOfPath`,
  `unlocalizedPath` and `alternatePaths`), never by hand. `hooks.server.ts` fills
  `<html lang="%lang%">` in `app.html`. `SiteNav` links to the same page in the
  other language. An explicit choice is remembered in localStorage and restores that
  language on the next visit (`+layout.svelte`); `navigator.language` is deliberately ignored,
  as crawlers announce English. Tests reach English by going to `/en`.
- `content/portfolio.json` is the whole aggregate: `site` sections (including `ui`, the interface
  strings), `experience`, `posts`, `skills` and `projects`. It seeds the database, the unit tests
  and Playwright read it, and it is the fallback content source.
- Post bodies are HTML per language (`{ es, en }`), edited with Tiptap in
  `apps/backoffice/src/lib/components/RichTextEditor.svelte`, which has an HTML source mode.
  They are sanitised at build time and injected by `Article.svelte` with `{@html}`. The view
  model (`PostView`) carries only the rendered article, never the raw `body`, so unsanitised
  markup never reaches the page data. The renderer returns the opening
  paragraph or quote apart (`lead`), so anything that needs the whole article joins `lead + html`,
  as the RSS feed does. Code blocks in two languages are drawn there
  instead (`packages/adapters/src/html/figures.ts`): `mermaid` becomes a static SVG with its colours
  inside, and `chart` (`label: value unit` lines) becomes HTML bars. Feed readers show both. A
  `caption:` line is the caption, and a block that cannot be drawn fails the build. An `<aside>` right after a paragraph is a margin note (`notes.ts`): the renderer numbers it and
  links it from the paragraph. The article's layout and typography are the `.post*` classes in `app.css`,
  shared by the page and the dialog, with each block's width set by its tag. A new allowed tag means editing the renderer's allow-list and that stylesheet. Adding a site section or
  UI string means editing `site.ts` (domain), the `site_section` enum (migration) if it is a new
  section, the descriptors in `forms.ts`, and the snapshot. A new UI string also needs a value in
  `UI_DEFAULTS`: the database does not have it yet, and without one the next deploy would fail. The
  sections declared with `v.object` ignore stored fields the page no longer uses.
- `apps/web/src/lib/components/` has the pieces the pages are made of. The sections that are
  only a list of rows are written in `+page.svelte`. `+error.svelte` has no content data, so its
  strings live in it.
- Images follow a naming convention instead of a manifest: an optimised image is
  `<stem>-{640,960,1280,1920}w.webp`, and the stored URL is the widest (`IMAGE_WIDTHS`,
  `srcsetFor` in `packages/domain/src/images.ts`). `Image.svelte` and the article renderer derive
  `srcset` from it. Only the LCP image may pass `priority`. The `ImageOptimizer` port (sharp) and
  the `MediaStore` port (Supabase Storage or the filesystem) meet in the `uploadImage` use case,
  shared by the backoffice's Media page and `pnpm images:optimize`.
- Images in rows are grey and ease into colour while their row is hovered or focused. Inside a post
  they are always in colour. The About portrait is always grey.
- Every page has a `<main id="main" tabindex="-1">`, the target of the skip link in `+layout.svelte`.
- Small text uses `accent-700`/`neutral-700`, and white text sits on `accent-600`: the base
  `accent` red is below AA contrast at body sizes. The base red stays for large
  display type and rules.

### Motion

Every effect starts from the finished state and changes only `translate`, `scale` and `opacity`, so
nothing moves the layout. With `prefers-reduced-motion` or on paper the page is
complete and still; without scroll-driven animations it is complete, and only the names, the caret
and the squash move. The list of effects is the "Movimiento" page of the canvas.

- What depends on the **scroll position or on time** is CSS, in the Motion block of `app.css`: the
  names, the caret, the parallax, the entrances and the red progress line of the bar. Scroll-driven
  effects sit inside its `@supports`; never move an entrance out of it, as it would leave the content
  at `opacity: 0` in browsers without them.
- What depends on the **scroll speed** is `squash` in `apps/web/src/lib/motion.ts`, which flattens the
  names. It sets `scale`, the property the CSS animations leave free on them.

Nothing follows the pointer: the user removed the pull of the buttons, though the canvas still has it.

`Hero.svelte` (the names over "ZAMBUDIO") and `CodeBand.svelte` are shared by the home page and the 404. The names alternate only when there are three.

The blog reader is a native `<dialog>` opened with `showModal()`, so Esc, focus trapping and
inerting the page come from the platform; do not reintroduce manual scroll locking.

## Conventions

- Versions are pinned: exact versions in every `package.json` (no `^`/`~`), pnpm with its sha512
  in `packageManager`, and workflow actions by commit SHA with the version in a comment.
  `savePrefix: ""` in `pnpm-workspace.yaml` makes `pnpm add` pin too; Renovate proposes the
  updates.
- SvelteKit 3: its options live in each app's `vite.config.ts` (there is no `svelte.config.js`), param
  matchers in `src/params.ts`, and `src/lib` is imported as `#lib/…` with the file extension.
- Svelte 5 runes throughout (`$state`, `$props`, `$derived`, `$effect`). No stores, no
  `export let`.
- `*.svelte.ts` rune modules need the TS parser, which `eslint.config.js` sets explicitly; the
  svelte parser cannot read them.
- `@typescript-eslint/no-deprecated` is an error, so a dependency update that deprecates something
  we call fails the lint. It needs type information: a new `.ts` file outside every `tsconfig.json`
  goes in `allowDefaultProject` in `eslint.config.js`.
- The skills in `.agents/skills/` and their links in `.claude/skills/` are third-party and stay out of
  git; only `skills-lock.json` is committed. The exception is the project's own `figuras-blog`, on
  how to write a post's charts and diagrams; another one of ours needs its own line in `.gitignore`. `npx autoskills install --frozen-lockfile -a claude-code`
  installs them from it. Where a skill and this file disagree, this file wins.
- Playwright specs live in `apps/web/tests/` and run against a production build, not the dev
  server. `page.spec.ts` covers structure and behaviour (sections, language toggle, the reader
  dialog); `content.spec.ts` asserts the content really drives the page; `a11y.spec.ts` runs axe. They
  test `content/portfolio.json` plus `tests/sample-posts.ts`, since the snapshot has no posts.
  `PLAYWRIGHT_PORT` changes the port when 3000 is taken.
- Workspace packages are TypeScript source (no build step) and import each other's files with
  explicit `.ts` extensions (`allowImportingTsExtensions`, `erasableSyntaxOnly`), so Node can run
  the scripts in `packages/adapters/scripts` directly.
- Keep the domain pure and the use cases curried; prefer `Result` over exceptions, and immutable
  updates over mutation. A throw belongs only in a composition root (`unwrap`).
- Security headers live in `firebase.json`. The CSP is enforced twice, as `csp` in `vite.config.ts` (a per-page
  `<meta>` with the hydration script's hash) and as a header (`frame-ancestors`, plus a
  `'unsafe-inline'` script-src that the meta policy still narrows). A new external resource means
  editing both, and Playwright fails on any violation.
- `firebase.json` points at `apps/web/build/` and has **no rewrites**. Every route is a built file
  (`cleanUrls` maps `/blog/x` to `blog/x.html`), so an unknown path gets Firebase's `404.html`
  with a real 404 status, not the home page. `/en` is `en.html`, next to the `en/` folder of
  English posts and feed. `vite.config.ts` tolerates `/[[lang=lang]]/blog/[slug]` and its
  `og.png` having no pages while there are no posts (`handleUnseenRoutes`), and nothing else.

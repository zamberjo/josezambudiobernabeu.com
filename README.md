# JoseZambudioBernabeu.com

Personal portfolio. SvelteKit + Tailwind, built as a static site and served from Firebase Hosting.
Content lives in Supabase and is edited from a local backoffice. The site reads it at build time,
so visitors get plain prerendered HTML and never talk to the database.

```
apps/backoffice ──ContentCommands──▶ Supabase ◀──PortfolioReader── CI: build apps/web ──▶ Firebase
       └──────── PublishTrigger (repository_dispatch) ──────────────▲
```

## Layout

A pnpm monorepo organised as ports and adapters:

| Package                | Role                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| `packages/domain`      | Valibot schemas (types are inferred from them), rules, pure selectors |
| `packages/application` | Ports (function types) and curried use cases returning `Result`       |
| `packages/adapters`    | JSON, Supabase, GitHub and in-memory implementations of the ports     |
| `apps/web`             | The public site; its composition root runs only while prerendering    |
| `apps/backoffice`      | Local-only editor (SvelteKit + adapter-node)                          |
| `supabase/`            | Migrations, config and seeds for the content database                 |
| `content/`             | `portfolio.json`: the content snapshot (seed source and test fixture) |

## Development

```bash
pnpm install
pnpm dev                 # the site, from content/portfolio.json
pnpm test:unit           # domain, use cases, adapters (Vitest)
pnpm test                # the site's Playwright suite, against a production build
```

### With the database

```bash
pnpm db:start            # supabase start (Docker); ports 544xx, see supabase/config.toml
pnpm build:local         # build the site from the local database instead of the snapshot
pnpm test:db             # adapter integration tests against the local stack
```

`pnpm db:reset` recreates the local database from the migrations and `supabase/seeds/`.

### Backoffice

```bash
cp apps/backoffice/.env.example apps/backoffice/.env   # fill in from `supabase status`
pnpm backoffice          # http://localhost:5174
```

Locally, sign in as `admin@josezambudiobernabeu.local` / `admin-local` (seeded by
`supabase/seeds/00_local_admin.sql`). Saving writes to Supabase; **Publish** validates the whole
content and triggers the deploy workflow, which needs `GITHUB_TOKEN` in the backoffice's `.env`.
`pnpm --filter backoffice test` drives it end to end on its own port (5184), always against the
local stack and without a GitHub token, so it never touches production or deploys.

### Previewing before publishing

```bash
pnpm preview:content     # the site on :5173, reading the database in apps/backoffice/.env
pnpm dev:local           # the same, but always against the local stack
```

Both run the site in dev mode, where the page's content is loaded on every request: save in the
backoffice, reload the preview, and the change is there. Drafts show here, and only here. Nothing
is built or deployed until you press **Publish**. For a check of the exact production output,
`pnpm build:local && pnpm preview` prerenders from the local database and serves the result.

## Content

Every visible string, interface labels included, is a `{ "es": …, "en": … }` pair. In the database
it is a `jsonb` column checked by `is_localized()`; in code it is the domain's `Localized` type.

- **Editing** happens in the backoffice. Its forms are field descriptors in
  `apps/backoffice/src/lib/forms.ts`.
- **The snapshot** `content/portfolio.json` is what the tests and PR previews build from.
  `pnpm content:export` refreshes it from the database, and `pnpm content:seed` regenerates
  `supabase/seeds/10_content.sql` from it.
- **Blog posts** have an HTML body per language, written in the backoffice's WYSIWYG editor
  (Tiptap). Its **HTML** button edits the source directly, so any markup can go in, and an
  article the visual editor cannot represent, such as one with a table, opens in HTML mode rather
  than losing it. At build time `packages/adapters/src/html` sanitises the body against an
  allow-list and numbers every `<h2>`; the same headings make the reader's side index. The reading
  time comes from each language's word count (`readingMinutes`, 220 words a minute), so nobody
  types it and it cannot go stale. The opening paragraph reads as the lede, and the newest
  published post becomes the featured card.
- **Every page exists once per language**: Spanish at the root (`/`, `/blog/<slug>`) and English
  under `/en` (`/en`, `/en/blog/<slug>`). Each is prerendered in its language, with
  `<html lang>` set, and links to its translation with `hreflang` (Spanish is `x-default`), so
  search engines index both. The ES/EN toggle links between them, and a visitor who uses it gets
  that language back on their next visit.
- **Share cards**: every page has a 1200×630 Open Graph/Twitter image. Each post gets its own,
  drawn at build time in each language with its title, reading time, tags and cover, and served
  next to its page (`/blog/<slug>/og.png`, `/en/blog/<slug>/og.png`). `packages/adapters/src/og`
  lays it out with satori and rasterises it with resvg, so the build needs no browser. The home
  page uses the default card, `static/assets/og.png`, which is HTML rendered in Chromium
  (`apps/web/scripts/og-image.ts`); after changing it, run `pnpm --filter web og:image` and
  commit the PNG.
- **Every published post has its own URL**, `/blog/<slug>`, prerendered with its canonical link,
  Open Graph card and `BlogPosting` structured data, and listed in `/sitemap.xml`. On the home
  page a card opens the reader over the page at that same URL.
- **Drafts are not on the site.** The build leaves them out: no card, no page, no feed entry.
  They only show in the dev preview (`pnpm preview:content`), so they can be read before
  publishing.
- **RSS**: `/rss.xml` (Spanish) and `/en/rss.xml` (English) carry the 20 newest published posts
  with the full article, linking to the posts' pages in their own language. Every page advertises
  both in its `<head>`, so feed readers find them from the site's address, and the footer's Blog
  column links to the one in the visitor's language. Drafts never reach subscribers.
- **A blog with nothing published** hides the whole Blog section, along with its nav entry and
  footer column, and the other sections renumber themselves.

The article typography lives in `apps/web/src/app.css` under `.article`. To allow a new tag in
articles, add it to the renderer's allow-list and give it a style there.

## Images

Every image the site shows should be an optimised set: WebP at 640, 960, 1280 and 1920 px wide,
named `<stem>-<width>w.webp`. The stored URL is always the widest, and the site derives the
`srcset` from it (`srcsetFor` in `packages/domain`), so the browser downloads the size the screen
needs.

- **Through the backoffice**: a post's **Portada** field has its own _Subir imagen_ button, and
  the Media page takes any other image. Either way uploads are optimised with `sharp` before they
  reach Supabase Storage, and the field keeps the widest variant's URL. A pasted URL that is not an
  optimised set is flagged, since it would be served at its original size.
- **Committed to the repo** (`apps/web/static/assets/blog/`): drop the PNG/JPEG in and run
  `pnpm images:optimize`, which writes the variants and removes the original. CI runs
  `pnpm images:check` and fails if an unoptimised PNG/JPEG over 200 KB is left behind.

The cover on a post's own page is its Largest Contentful Paint, so it loads eagerly with
`fetchpriority="high"`; every other image is lazy.

## Performance and SEO checks

```bash
pnpm lighthouse          # production build, every page, 3 runs each; reports in .lighthouseci/
```

Every pull request also runs the Playwright suite against a production build, and so does every
deploy before it publishes: a failing spec stops it. When a spec fails, the job uploads the HTML
report, with a trace of the failure, as the `playwright-report` artifact.

Lighthouse CI audits the production build. A Lighthouse run against `pnpm dev` or
`pnpm preview:content` is not representative: the dev server ships unbundled modules and renders on
every request, which is where "Duplicated JavaScript", a deep network dependency tree and slow
document latency come from. Budgets live in `lighthouserc.cjs` (every category ≥ 90, CLS ≤ 0.1),
and the `lighthouse` job enforces them on each pull request.

## Crawlers and AI

`apps/web/static/robots.txt` lets search engines and AI search assistants in, and keeps the
crawlers that gather AI training data out (GPTBot, ClaudeBot, Google-Extended, CCBot and others).
Each company runs its search crawler under a separate user agent, so blocking training does not
drop the site from ChatGPT search, Perplexity or Google. The file also states those terms in the
format of [contentsignals.org](https://contentsignals.org) (`search=yes, ai-input=yes,
ai-train=no`), with a `Content-Signal` directive in the `User-agent: *` group.

`robots.txt` is a request that well-behaved crawlers honour. Enforcing it needs a proxy in front
of Firebase Hosting, which cannot filter by user agent: Cloudflare's AI Crawl Control can block
those crawlers, or charge them per request with Pay per crawl.

## Dependency updates

Every version is pinned. Packages in each `package.json` use exact versions, with no `^` or `~`,
and pnpm itself is pinned with its sha512 in `packageManager`. Workflow actions are pinned by commit
SHA, with the version in a comment (`actions/checkout@<sha> # v4.4.0`), since a tag can be moved.
The lockfile records each package's integrity hash, so `pnpm install` rejects a tarball that
changed.

Renovate keeps the pins current. It runs as a GitHub Action (`.github/workflows/renovate.yaml`) on
Thursdays at 17:07 Europe/Madrid, or by hand from the Actions tab, and opens PRs following
`renovate.json`. Minor updates arrive in one PR, and so do patches, which merge themselves when CI
passes. Majors come one by one, except SvelteKit with its adapters, Supabase and Tiptap, whose
packages move together. A minor of a 0.x version can break, so it also gets its own PR. CI does not
run the backoffice's tests. It waits three days after a release, longer than pnpm's own `minimumReleaseAge`, so
`pnpm install` never rejects what it proposes. Each run also refreshes the lockfile, and the
Dependency Dashboard issue lists what is pending.

The workflow's cron is the only schedule, in Madrid time (`timezone: Europe/Madrid`), and
`renovate.json` has none. GitHub can start a scheduled run hours late, and a Renovate time window
would then skip it. Renovate runs from its Docker image, pinned by digest, which Renovate also
updates. Run by hand, the workflow takes a dry run, which works out the updates without creating
branches or PRs, and a log level.

It authenticates as a GitHub App, so its PRs trigger CI: PRs opened with the default
`GITHUB_TOKEN` do not trigger other workflows. The app needs _Contents_, _Pull requests_,
_Issues_ and _Workflows_ set to read and write, and _Metadata_ to read, and must be installed on
this repository. The workflow reads its client ID from the `RENOVATE_APP_CLIENT_ID` repository
variable and its private key from the `RENOVATE_APP_PRIVATE_KEY` secret.

## Security headers

`firebase.json` sends, on every response: HSTS, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a
`Permissions-Policy` that turns off camera, microphone, geolocation, payment, USB and Topics, and
`Cross-Origin-Opener-Policy: same-origin`.

The Content Security Policy is enforced twice, and a page must satisfy both:

- **Per page, in a `<meta>`** (`kit.csp` in `apps/web/svelte.config.js`). SvelteKit hashes the
  one inline script it writes, the hydration bootstrap, into `script-src`, so that script runs
  and no other inline script can.
- **As a header** (`firebase.json`), which adds what a `<meta>` cannot carry:
  `frame-ancestors 'none'`. A static header cannot know each page's hash, so its `script-src`
  allows `'unsafe-inline'`. That loosens nothing: the meta policy still demands the hash.

Images may come from any HTTPS origin (`img-src https:`), as covers can live in Supabase Storage.
Allowing a new kind of resource, such as an embedded video's `frame-src` or an analytics
script, means editing both policies. The Playwright suite fails on any CSP violation.

## Deploy

Pushing to `main`, running the workflow by hand, or pressing **Publish** in the backoffice
(`repository_dispatch: content-published`) runs `.github/workflows/deploy.yaml`. The workflow needs
these repository secrets:

| Secret                                          | Purpose                                        |
| ----------------------------------------------- | ---------------------------------------------- |
| `FIREBASE_SERVICE_ACCOUNT_JOSEZAMBUDIOBERNABEU` | Service-account JSON, Firebase Hosting Admin   |
| `SUPABASE_URL`                                  | The project URL                                |
| `SUPABASE_PUBLISHABLE_KEY`                      | Publishable/anon key; it can only read `api.*` |

Until `SUPABASE_URL` exists, the build falls back to the committed snapshot.

### First-time Supabase setup

1. **Schema and policies.** `supabase db push` applies `supabase/migrations`:

   ```bash
   supabase link --project-ref <ref>
   supabase db push
   ```

2. **Expose the `api` schema.** In the dashboard, go to _Project Settings → Data API → Exposed
   schemas_ and add `api`, keeping `public` and `graphql_public`. Locally `supabase/config.toml`
   does this, but it is a project setting, not part of the database, so `db push` does not carry
   it. Without it every read fails with `Invalid schema: api`.

3. **Content, once.** The migrations create empty tables. Load the snapshot either by pasting
   `supabase/seeds/10_content.sql` into the _SQL Editor_, or with the connection string from
   _Connect_:

   ```bash
   psql "$REMOTE_DB_URL" -f supabase/seeds/10_content.sql
   ```

   Run it only once: a second run fails on the unique keys. Until it has run, reads fail with
   `site.meta: Invalid key: Expected "meta" but received undefined` (and the same for every
   section), and the backoffice refuses to publish.

4. **An editor.** Sign-ups are disabled, so create your user by hand under _Authentication → Users
   → Add user_, with _Auto Confirm User_ checked. Then grant it write access in the SQL Editor:

   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```

5. **Point the backoffice at it.** In `apps/backoffice/.env`, set `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY` from _Project Settings → API Keys_.

To deploy by hand:

```bash
CONTENT_SOURCE=supabase SUPABASE_URL=… SUPABASE_PUBLISHABLE_KEY=… pnpm build
npx -y firebase-tools deploy --only hosting
```

## Architecture decisions

The decisions behind this layout, and the ones it replaced, are in [docs/adr](docs/adr/README.md).
The roadmap and the order in which its pull requests merge are in
[docs/plan-mejoras.md](docs/plan-mejoras.md).

### Previous Versions

- [React version](https://github.com/zamberjo/josezambudiobernabeu.com/tree/react)

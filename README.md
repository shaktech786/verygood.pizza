# verygood.pizza

Shak's gaming stream site. One job: get visitors into the Twitch stream (twitch.tv/verygoodpizza), or into YouTube clips when he's offline.

## Design system

A 2007 LAN-era game client: olive bevelled panels, tan text, amber console, pepperoni red only for "live" and the primary action. No UI library — tokens live in `app/globals.css`, components use CSS Modules.

- **Server browser** (`components/ServerBrowser.tsx`) — live/offline status from Twitch Helix, rendered on the server (ISR, 60s). No client JS.
- **Games** (`components/GameList.tsx`, `content/games.ts`) — every game Shak plays with its genre, so the site isn't read as CS-only. Adding a game is one entry in `GAMES` plus its id in `LIBRARY`.
- **Killfeed** (`components/Killfeed.tsx`) — Shak's own clips as killfeed lines, filterable by game, click-to-play. Follows `#clips/<game>` and `#clip/<id>`.
- **Prelive** (`components/Prelive.tsx`) — promo for Shak's own streaming toolkit, always below the Twitch action.
- **Console** (`components/Console.tsx`, `lib/console/`) — press `~` or tap Console. 113 commands in six groups plus secrets.

Fonts: Saira Stencil One (display), Verdana/Tahoma stack (body), Share Tech Mono (console only).

### The metaphor must not cost a visitor anything

Most visitors have never played Counter-Strike 1.6, so every themed element also says what it is in plain words:

- The top bar links to Live, Clips, Games and About by name.
- Killfeed lines carry a thumbnail with a play mark, and the first clip is already open as a poster with a Play button.
- The console works by tapping alone: starter chips, live suggestions while typing, and any underlined line runs its command. Unknown input offers the nearest command and the `menu`.

`e2e/usability.spec.ts` guards these.

### Search and sharing

- `lib/seo.ts` is the one place that knows the site's URLs: sitemap entries, per-game pages and the JSON-LD (`WebSite`, `Person`, and a `VideoObject` list of clips). `app/sitemap.ts`, `app/robots.ts` and `app/manifest.ts` are generated from it; `lastmod` is the newest clip's date, so adding a clip updates the sitemap.
- Every game with at least one clip gets a page at `/games/<id>` (`app/games/[game]/page.tsx`) with its own title, description and canonical URL. Adding clips for a new game adds its page and sitemap entry automatically.
- The share card is `app/opengraph-image.tsx` (`lib/og.tsx`), rendered at build time.
- `public/llms.txt` describes the site for AI search; update its game list when a game gets its first clip.
- Search console ownership is proven by two files that must stay: `public/googleb3d0dbb979e52eff.html` (Google Search Console) and `public/BingSiteAuth.xml` (Bing Webmaster Tools). The sitemap is submitted in both.

### Adding a console command

Commands live in `lib/console/commands/*.ts`, one object per command: `help`, `group`, optional `usage`, `aliases`, `args` (for completion) and a pure `run(args, ctx, raw)` that returns lines and at most one action. Page effects (opening a link, playing a clip, a screen effect) are actions that `components/Console.tsx` performs, so every command stays unit-testable. Give a line a `run` to make it tappable. `tests/console.test.ts` runs every command and pins the total, so update the count there when adding one.

## Content rule: only Shak's own clips

The YouTube channel also hosts reposts of other creators' content. Featured clips come from the hand-curated allowlist in `content/clips.ts`; new uploads are never pulled in automatically. `content/reposted.ts` lists known reposts and `tests/content.test.ts` fails if any of them is featured.

## Develop

```bash
npm install
npm run dev          # local dev
npm test             # vitest unit tests
npm run build && npm run test:e2e   # Playwright layout + axe guard (port 3107)
npm run typecheck && npm run lint
```

Env (`.env.local`, and Vercel): `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`. Without valid credentials the server browser shows a neutral "status unavailable" state and still links to Twitch.

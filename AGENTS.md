# verygood.pizza

Gaming stream site with one job: get visitors into the Twitch stream, or into YouTube clips when it is offline.
Next.js, React, TypeScript, CSS Modules. No UI library. Uses npm and Node 24 in CI.

## Commands

- `npm run dev`: local dev server.
- `npm run verify:push`: typecheck then lint. Fast, run before pushing.
- `npm run verify`: verify:push, unit tests, build. Run before calling work done.
- `npm run typecheck`, `npm run lint`, `npm test` (Vitest, run once), `npm run build`.
- `npm run test:e2e`: Playwright layout, SEO, header and axe tests. Build first. Not part of `verify`.

CI (`.github/workflows/ci.yml`) also runs a dependency audit and the Playwright tests.

## Layout

- `app/`: routes. Design tokens live in `app/globals.css`.
- `components/`: UI, each with its CSS Module.
- `content/`: games, clips, links and the known reposts list.
- `lib/`: console commands (`lib/console/commands/`), SEO (`lib/seo.ts`), Twitch status (`lib/twitch.ts`).
- `tests/`: Vitest unit tests. `e2e/`: Playwright.
- `public/`: static files, including `llms.txt`.

## Hazards

- Only feature the owner's own clips. The YouTube channel also holds reposts. New uploads are never pulled in
  automatically. `tests/content.test.ts` fails if anything in `content/reposted.ts` is featured.
- Every themed element must also say what it is in plain words. `e2e/usability.spec.ts` guards this.
- `tests/console.test.ts` pins the number of console commands. Update it when you add one.
- A console command's `run(args, ctx, raw)` stays pure. `components/Console.tsx` performs page effects.
- Do not remove the two search console ownership files in `public/` (`google*.html`, `BingSiteAuth.xml`).
- Update the game list in `public/llms.txt` when a game gets its first clip.
- Twitch credentials come from the environment (see `.env.example`). The build and unit tests work without them.
- Security headers and a Content-Security-Policy are tested on every route. A new external source needs a policy change.
- This repository is public.

See `README.md` for the design system and the search setup.

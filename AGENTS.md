# AGENTS.md

Keep this file current: if a change makes anything here wrong or incomplete, update it in the same change.

This project is open source. Keep the code simple, minimal and close to the defaults of each tool. Do not add an abstraction, option or dependency until something needs it.

## Tech Stack

See the Tech Stack section of `README.md`. If you add, remove, or change a core technology, update it in the same change.

Most of this tech stack had a recent major version, so your training data is likely stale. When unsure about an API, check the official docs instead of guessing.

## Skills

- Use the **svelte-code-writer** and **svelte-core-bestpractices** skills whenever you write or edit Svelte code. Remote functions are enabled, so use those. The enhanced-img plugin is added, so use that for images. Always check the official docs.
- Use the **shadcn-svelte** skill whenever you add or change UI. The component source lives in `src/lib/components/ui` and is ours to change: add components with the CLI as needed and edit existing ones freely.
- If a skill is missing, say so in your reply and ask the user to install it.

## Checks

- Before you finish, run `npm run format`, `npm run lint`, `npm run check` and `npm test -- --run`. CI runs the same checks on every pull request.
- Oxfmt owns the formatting, so do not format by hand. Run it after adding a component with the shadcn-svelte CLI, which writes its own style.
- Oxlint reads only the scripts of a `.svelte` file; `npm run check` covers the markup.
- Tests use Vitest in Node and sit next to the code they cover, as `src/**/*.test.ts`. Each one needs at least one `expect`.
- Keep the config close to the defaults. Generated and vendored files are listed in `ignorePatterns`.

## Design

- All design tokens live in `src/routes/layout.css`. Do not hard-code a colour in a component; add a token, with a light and a dark value, if one is missing. Drawings that are the same in both themes (the landing's phone, the Google mark) are the exception.
- The look is ink on paper with one colour. `primary` is ink and `accent` is a hover surface, as in shadcn. The one colour is `brand` (`bg-brand`, `text-brand`): use it for the single lit thing on a screen. A signed-in person picks it from the presets in `src/lib/accents.ts`; `hooks.server.ts` renders their choice as `data-accent` on `<html>`.
- Few words, real depth, and motion that respects `prefers-reduced-motion`. Every screen has to look finished on a phone and on a desktop, in light and in dark.

## Data

- Data is read and written through remote functions in `src/lib/*.remote.ts`, validated with Valibot. There are no `+page.server.ts` loads or form actions, and the only `+server.ts` routes are the dev-only ones under `src/routes/dev`.
- Every remote function that needs a signed-in user calls `requireUser` from `src/lib/server/guard.ts` itself: a check in the page does not protect the function behind it. Pages that need sign-in await `requireMe()`.
- A split is one row: its week is a JSON array of seven days, Monday first, typed in `src/lib/split.ts`. A day with no exercises is a rest day.
- A username that should lead to someone else's page, such as one that could be used to impersonate them, goes in `REDIRECTS` in `src/lib/usernames.ts`. That also keeps anyone from taking it; check first that nobody has it.
- Exercise suggestions live in `src/lib/exercises.ts`. Custom names are allowed. An exercise's `id` identifies its row for workout progress, even when the same exercise appears twice.
- Each exercise has sets and either free-text `reps` (no unit) or a numeric `amount` per set with a time or distance `unit`. Use `target` for the whole row and `perSet` for a single set.
- Every catalog exercise has a description in `src/lib/demo/details.ts` and a movement in `src/lib/demo/move.ts`, which delegates cardio loops to `src/lib/demo/cardio.ts`. Set `cycleMs` in `details.ts` for loops that need a different pace. A custom name gets a demo only if it matches a complete catalog name.
- Routine thumbnails render the viewer's character on demand. All rows share one WebGL renderer and reuse stills for repeated exercises. Keep the dialog preview at player resolution with the same camera framing as the live demo. Only the row copy is thumbnail-sized.
- Character choices live in `src/lib/character.ts`. Keep the SVG portrait in `avatar.svelte` and the 3D model in `src/lib/demo/model.ts` in sync. Portraits show their owner's character. Demos, rest days and celebrations use the viewer's character (Classic for guests). The app and character share one accent. Load Three.js only from the mounted `figure-canvas.svelte`.
- Search keywords only suggest exercises. The first pick on an untouched new row can use `measuredTargets` in `src/lib/exercises.ts`. Keep edited and saved targets intact when renaming exercises.
- Following a split makes it your Today; a user follows one split at a time. The button for it reads "Use this split". Workout progress stays in the browser (`src/lib/workout.svelte.ts`); nothing about a workout is stored on the server.
- Forking (`/[username]/[slug]/fork`) opens the editor filled in with someone else's split and stores nothing until Save. `split.forked_from` keeps the original for the credit and the fork count, and is cleared when the original is deleted. A saved fork becomes your Today only if you were using the original, or had no Today.
- Saved splits (`/me/saved`) are private bookmarks in `saved_split`. They point to the original splits. Saving or removing one leaves Today and follower counts alone.

## Database

- Drizzle with Neon over HTTP: there are no interactive transactions.
- The schema is `src/lib/server/db/schema.ts`. `auth.schema.ts` is generated by `npm run auth:schema`; never edit it by hand.
- Schema changes always go through migrations (`npm run db:generate`, commit the file, `npm run db:migrate`), never `drizzle-kit push`. Do not edit a migration that has been applied; write a new one.

## Auth

- Better Auth, configured in `src/lib/server/auth.ts`. Google is the only way to sign in. Keep the profile scope for the name. Discard the photo and the Google ID token that can contain its URL.
- A preview deployment has its own address, which Google will not redirect to, so it signs in through production with the OAuth proxy plugin. `OAUTH_PROXY_SECRET` is shared by production and previews and switches the plugin on. The secrets every preview shares are the Worker's Previews Base secrets, set with `wrangler preview base-config secret put`, the one thing `cf` cannot do yet; without the proxy secret, as in local development, sign-in goes straight to Google. Production never signs anyone in from a proxied profile: those paths are disabled there.
- Email and password is enabled in development only, for `/dev/login?as=<name>`, so the app can be run and tested without Google credentials. Keep everything under `src/routes/dev` behind the `dev` check.

## Deployment

- The app runs on Cloudflare Workers through `@sveltejs/adapter-cloudflare`. The Worker is described in `cloudflare.config.ts` and managed with the Cloudflare CLI, `cf`. There is no Wrangler config: do not add one.
- Three workflows in `.github/workflows`: `deploy-production.yml` checks, tests and builds, then migrates the production database and deploys, on every push to `main`, so whatever lands on `main` goes live. `deploy-preview.yml` checks formatting, lints, checks types, tests and builds every pull request and gives one from this repository a preview Worker on its own Neon branch, copied from production. `cleanup-preview.yml` deletes both when the pull request closes.
- A migration is applied before the code that needs it is deployed, and a preview database starts as a copy of production. Write migrations that the code already running can live with.
- An environment variable is declared in three places: `src/env.ts`, `cloudflare.config.ts` and `.env.example`. The Cloudflare one is not optional: a Worker is only given the variables listed there. Its production value is a secret on the Worker. A build has no secrets, which is why `src/env.ts` gives each one a stand-in while building.
- Server code runs in a Worker: no file system, and nothing random, timed or fetched while a module loads. Do that work inside a function. `npm run build` then `npm run preview` runs the built Worker locally and shows such mistakes.

## Git Commits & Branches

- Do not add the coding agent as a co-author on commits: no `Co-Authored-By` trailers, "Generated with" lines, or similar AI attribution in commit messages, branch names, PR titles or PR descriptions.
- Write concise commit messages describing the change itself.
- Any non-trivial change goes on a feature branch with a PR; never push directly to `main`.
- If you push more changes to a branch after its PR is opened, update the PR description so it still reflects the full change set.

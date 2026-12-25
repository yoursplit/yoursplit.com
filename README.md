# [yoursplit.com](https://yoursplit.com)

Build your weekly workout split and share it with a link.

## Tech Stack

- **[Svelte](https://svelte.dev)** (Svelte 5) - frontend framework
- **[SvelteKit](https://svelte.dev/docs/kit)** (SvelteKit 3) - full-stack framework
- **[Tailwind CSS](https://tailwindcss.com)** (Tailwind 4) - styling
- **[Three.js](https://threejs.org/)** - browser-rendered exercise demos
- **[shadcn-svelte](https://shadcn-svelte.com)** - UI components (built on **[bits-ui](https://bits-ui.com)**)
- **[Better Auth](https://better-auth.com)** - authentication (Google sign-in)
- **[Drizzle ORM](https://orm.drizzle.team)** - database queries and migrations
- **[Neon](https://neon.com)** - serverless Postgres
- **[Cloudflare Workers](https://workers.cloudflare.com)** - hosting
- **[Oxlint](https://oxc.rs/docs/guide/usage/linter)** and **[Oxfmt](https://oxc.rs/docs/guide/usage/formatter)** - linting and formatting
- **[Vitest](https://vitest.dev)** - tests

## Getting Started

```sh
npm i
cp .env.example .env
```

Fill in `.env`:

| Variable                                   | Value                                                                                                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                             | A [Neon](https://neon.com) connection string. Use your own project, or your own branch of a shared one.                                                                   |
| `ORIGIN`                                   | `http://localhost:5173`                                                                                                                                                   |
| `BETTER_AUTH_SECRET`                       | Any long random string, for example from `openssl rand -base64 32`.                                                                                                       |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional locally. A [Google OAuth client](https://www.better-auth.com/docs/authentication/google) with the redirect URI `http://localhost:5173/api/auth/callback/google`. |

Then create the tables and start the app:

```sh
npm run db:migrate
npm run dev
```

You do not need Google credentials to work on the app. In development, opening `/dev/login?as=alice` signs you in as a test user called alice (any name works), and `/dev/seed` fills an empty database with a few sample splits. Neither route exists in a production build.

`npm run dev` runs the app in Node. To run the built app the way it is deployed, in Cloudflare's local Workers runtime, use `npm run build` and then `npm run preview`.

## Checking your changes

```sh
npm run format # format every file
npm run lint   # look for mistakes
npm run check  # check types and Svelte components
npm test       # run the tests, again on every change
```

Every pull request has to pass all four. Tests sit next to the code they cover, as `src/**/*.test.ts`.

## Saved splits

Sign in and tap **Save** on any split. Open **Saved** to see your private list, newest first. Each bookmark opens the creator's latest version. Tap **Saved** on the split to remove it from your list.

Choose **Use this split** to switch your Today workout. Saving or removing a bookmark leaves Today unchanged.

## Forking a split

Tap **Fork** on someone else's split to open your own copy in the editor. Change what you like and press **Save**: the fork joins your splits and credits the original, which shows how many forks it has. Later changes to the original do not reach your fork.

If you were using the original, Today switches to your fork.

## Your character

Open **Account** to choose headwear, eyes, glasses, wristbands and shoes. Drag the preview to turn it. **Save character** updates your public portrait and the figure in your exercise demos, on rest days and at the end of a workout. Your character wears the app accent, which you can also change from the account menu.

## Exercise demos

Open `/browse/exercises` to try all the movements without signing in. Search for strength, bodyweight and cardio exercises, then rotate the view, drag through the movement or watch at half speed. The player loads Three.js in the browser when mounted. With reduced motion enabled, press Play to start. A short text description is available even without WebGL 2.

## Exercise targets

In the split editor, select the unit beside an exercise's target to switch between reps, seconds, minutes, meters, kilometers and miles. New rows suggest targets for cardio and holds, such as 5 km for Running and 3 × 30 sec for Plank. Use one set for a continuous effort or multiple sets for intervals. Reps can be a range or text such as AMRAP.

Tap **Start** on a timed set to count down. You can pause, resume or tap **Done** to finish the set early. At zero the set completes and the usual rest begins if more sets remain. Each timed set starts manually.

## Changing the Database

The schema lives in `src/lib/server/db/schema.ts`. Change it, then generate a migration, commit it and apply it:

```sh
npm run db:generate
npm run db:migrate
```

The auth tables in `auth.schema.ts` are generated from the Better Auth config. After changing that config, run `npm run auth:schema` before `npm run db:generate`.

## Deploying

The app runs on [Cloudflare Workers](https://workers.cloudflare.com). The Worker is described in `cloudflare.config.ts` and managed with the [Cloudflare CLI](https://developers.cloudflare.com/cf/), `cf`, which replaces Wrangler.

Three workflows do the work:

| Workflow            | When                                | What                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Deploy production` | A push to `main`                    | Checks, tests and builds it, applies new database migrations to production, then deploys.                                                                                                                                                                                                                                                                                                                                                  |
| `Deploy preview`    | A pull request is opened or updated | Checks formatting, lints, checks types, tests and builds it. A pull request from a branch of this repository also gets a [preview](https://developers.cloudflare.com/workers/previews/): its own copy of the Worker on its own [Neon branch](https://neon.com/docs/guides/branching-github-actions), copied from production, with the pull request's migrations applied. GitHub shows it on the pull request as a deployment, with a link. |
| `Cleanup preview`   | A pull request is closed            | Deletes its preview and its database branch.                                                                                                                                                                                                                                                                                                                                                                                               |

A pull request from a fork is checked, tested and built but gets no preview, because it gets no secrets. Google only redirects to the production address, so a preview signs in through production with Better Auth's [OAuth proxy](https://www.better-auth.com/docs/plugins/oauth-proxy): production takes Google's answer and hands the profile to the preview, encrypted with a secret the two share.

They need this in the repository settings:

| Name                    | Kind                                   | Value                                                                                                        |
| ----------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`  | Secret                                 | A Cloudflare API token that can edit Workers.                                                                |
| `CLOUDFLARE_ACCOUNT_ID` | Secret                                 | The Cloudflare account the Worker lives in.                                                                  |
| `NEON_API_KEY`          | Secret                                 | A Neon API key for the project.                                                                              |
| `NEON_PROJECT_ID`       | Variable                               | The Neon project.                                                                                            |
| `DATABASE_URL`          | Secret of the `production` environment | The production database, for migrations. Limit that environment to `main`, so a pull request cannot read it. |

In production the Worker reads the same five variables as `.env`, plus `OAUTH_PROXY_SECRET`. They are set once on the Worker as secrets, not in the repository:

```sh
npx cf workers secrets update ORIGIN --worker yoursplit --text "https://yoursplit.com"
```

A preview does not inherit them. The workflow gives each preview its own `DATABASE_URL` and `ORIGIN`; the rest are the Worker's [Previews Base](https://developers.cloudflare.com/workers/previews/configuration/#secrets) secrets, which every new preview starts with:

```sh
npx wrangler preview base-config secret put BETTER_AUTH_SECRET --worker-name yoursplit
```

| Previews Base secret   | Value                                                                   |
| ---------------------- | ----------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`   | A random string, different from production's.                           |
| `OAUTH_PROXY_SECRET`   | The same value as on production.                                        |
| `GOOGLE_CLIENT_ID`     | The same value as on production. A preview needs it to start a sign-in. |
| `GOOGLE_CLIENT_SECRET` | Any placeholder. Production holds the real one and talks to Google.     |

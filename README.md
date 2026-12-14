# [yoursplit.com](https://yoursplit.com)

Build your weekly workout split and share it with a link.

## Tech Stack

- **[Svelte](https://svelte.dev)** (Svelte 5) - frontend framework
- **[SvelteKit](https://svelte.dev/docs/kit)** (SvelteKit 3) - full-stack framework
- **[Tailwind CSS](https://tailwindcss.com)** (Tailwind 4) - styling
- **[shadcn-svelte](https://shadcn-svelte.com)** - UI components (built on **[bits-ui](https://bits-ui.com)**)
- **[Better Auth](https://better-auth.com)** - authentication (Google sign-in)
- **[Drizzle ORM](https://orm.drizzle.team)** - database queries and migrations
- **[Neon](https://neon.com)** - serverless Postgres

## Getting Started

```sh
npm i
cp .env.example .env
```

Fill in `.env`:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | A [Neon](https://neon.com) connection string. Use your own project, or your own branch of a shared one. |
| `ORIGIN` | `http://localhost:5173` |
| `BETTER_AUTH_SECRET` | Any long random string, for example from `openssl rand -base64 32`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional locally. A [Google OAuth client](https://www.better-auth.com/docs/authentication/google) with the redirect URI `http://localhost:5173/api/auth/callback/google`. |

Then create the tables and start the app:

```sh
npm run db:migrate
npm run dev
```

You do not need Google credentials to work on the app. In development, opening `/dev/login?as=alice` signs you in as a test user called alice (any name works), and `/dev/seed` fills an empty database with a few sample splits. Neither route exists in a production build.

## Changing the Database

The schema lives in `src/lib/server/db/schema.ts`. Change it, then generate a migration, commit it and apply it:

```sh
npm run db:generate
npm run db:migrate
```

The auth tables in `auth.schema.ts` are generated from the Better Auth config. After changing that config, run `npm run auth:schema` before `npm run db:generate`.

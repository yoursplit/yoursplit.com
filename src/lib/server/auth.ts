import {
  ORIGIN,
  BETTER_AUTH_SECRET,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  OAUTH_PROXY_SECRET,
} from '$app/env/private';
import { dev } from '$app/env';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { oAuthProxy } from 'better-auth/plugins/oauth-proxy';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';
import { pickUsername } from '#lib/server/username.ts';
import { ACCENTS } from '#lib/accents.ts';
import { classic, EYES, HEADWEAR, SHOES } from '#lib/character.ts';

// Google only redirects to production. A preview has its own address, so it signs in through
// production: production takes Google's answer and hands the profile to the preview, encrypted
// with a secret the two share. Without that secret, as on a laptop, sign-in goes straight to Google.
const PRODUCTION = 'https://yoursplit.com';

// A Google ID token can contain the photo URL too. We only need it during sign-in.
const discardIdToken = async () => ({ data: { idToken: null } });

export const auth = betterAuth({
  baseURL: ORIGIN,
  secret: BETTER_AUTH_SECRET,
  disabledPaths: [
    // Only our own account controls can change the public profile.
    '/update-user',
    // Production hands profiles on but never signs anyone in from one, so the shared secret
    // is no way into production.
    ...(ORIGIN === PRODUCTION ? ['/callback/google/oauth-proxy', '/oauth-proxy-callback'] : []),
  ],
  database: drizzleAdapter(db, { provider: 'pg' }),
  socialProviders: {
    google: {
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      prompt: 'select_account',
      mapProfileToUser: () => ({ image: undefined }),
    },
  },
  // Google is the only way in. Email and password exists in dev alone, for /dev/login.
  emailAndPassword: { enabled: dev },
  user: {
    additionalFields: {
      // `input: false`: only our own account form writes these. The default only satisfies
      // `required`; the hook below replaces it before the row is written.
      username: {
        type: 'string',
        unique: true,
        input: false,
        defaultValue: () => crypto.randomUUID(),
      },
      accent: { type: [...ACCENTS], input: false, defaultValue: classic.accent },
      headwear: { type: [...HEADWEAR], input: false, defaultValue: classic.headwear },
      eyes: { type: [...EYES], input: false, defaultValue: classic.eyes },
      glasses: { type: 'boolean', input: false, defaultValue: classic.glasses },
      wristbands: { type: 'boolean', input: false, defaultValue: classic.wristbands },
      shoes: { type: [...SHOES], input: false, defaultValue: classic.shoes },
    },
  },
  databaseHooks: {
    account: {
      create: { before: discardIdToken },
      update: { before: discardIdToken },
    },
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, image: null, username: await pickUsername(user.name, user.email) },
        }),
      },
    },
  },
  plugins: [
    ...(OAUTH_PROXY_SECRET
      ? [oAuthProxy({ productionURL: PRODUCTION, secret: OAUTH_PROXY_SECRET })]
      : []),
    sveltekitCookies(getRequestEvent), // make sure this is the last plugin in the array
  ],
});

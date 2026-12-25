import { building } from '$app/env';
import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot';

/**
 * Every variable but the last is required to run the app. A build has no secrets but still loads
 * the server code, so there each one falls back to a stand-in that only has to parse.
 */
const required = (standIn: string) => (building ? v.optional(v.string(), standIn) : v.string());

export const variables = defineEnvVars({
  DATABASE_URL: {
    description: 'The database connection string.',
    schema: required('postgresql://build@localhost/build'),
  },
  ORIGIN: {
    description: 'The app origin (base URL), e.g. `http://localhost:5173`.',
    schema: required('http://localhost'),
  },
  BETTER_AUTH_SECRET: {
    description:
      'Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).',
    schema: required('a stand-in for builds, never used to sign anything'),
  },
  GOOGLE_CLIENT_ID: {
    description:
      'Google OAuth client ID. See [Better Auth Google provider](https://www.better-auth.com/docs/authentication/google).',
    schema: required(''),
  },
  GOOGLE_CLIENT_SECRET: {
    description:
      'Google OAuth client secret. See [Better Auth Google provider](https://www.better-auth.com/docs/authentication/google).',
    schema: required(''),
  },
  OAUTH_PROXY_SECRET: {
    description:
      'Optional. Shared by production and its previews, so a preview can sign in through production. See [Better Auth OAuth Proxy](https://www.better-auth.com/docs/plugins/oauth-proxy).',
    schema: v.optional(v.string()),
  },
});

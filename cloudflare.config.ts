import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'yoursplit',
    compatibilityDate: '2026-12-10',
    observability: { enabled: true },
    // The variables of `src/env.ts`, named again because a Worker is only given what is listed
    // here: `npm run preview` reads these from `.env`, and a deploy stops if one is not set on
    // the Worker. The values themselves are never in this file.
    env: {
      DATABASE_URL: bindings.secret(),
      ORIGIN: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      OAUTH_PROXY_SECRET: bindings.secret(),
    },
  },
});

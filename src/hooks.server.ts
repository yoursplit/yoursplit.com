import type { Handle } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { building } from '$app/env';
import { ACCENTS } from '#lib/accents.ts';
import { auth } from '#lib/server/auth.ts';
import { REDIRECTS } from '#lib/usernames.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

export const handle: Handle = async ({ event, resolve }) => {
  const [, name, ...rest] = event.url.pathname.split('/');
  const username = REDIRECTS.get(name);
  // Temporary, so browsers do not hold on to a redirect we later change.
  if (username) redirect(307, ['', username, ...rest].join('/') + event.url.search);

  const session = await auth.api.getSession({ headers: event.request.headers });

  if (session) {
    event.locals.session = session.session;
    event.locals.user = session.user;
  }

  const response = await svelteKitHandler({
    event,
    // The page arrives already wearing the user's accent colour, so it never flashes blue.
    resolve: (event) =>
      resolve(event, {
        transformPageChunk: ({ html }) =>
          html.replace('%app.accent%', event.locals.user?.accent ?? ACCENTS[0]),
      }),
    auth,
    building,
  });

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
};

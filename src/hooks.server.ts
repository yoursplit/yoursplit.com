import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

export const handle: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	return svelteKitHandler({
		event,
		// The page arrives already wearing the user's accent colour, so it never flashes blue.
		resolve: (event) =>
			resolve(event, {
				transformPageChunk: ({ html }) => html.replace('%app.accent%', event.locals.user?.accent ?? 'blue')
			}),
		auth,
		building
	});
};

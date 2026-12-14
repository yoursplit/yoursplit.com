import * as v from 'valibot';
import { invalid, redirect } from '@sveltejs/kit';
import { command, form, getRequestEvent, query } from '$app/server';
import { eq } from 'drizzle-orm';
import { ACCENTS } from '#lib/accents.ts';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { requireUser } from '#lib/server/guard.ts';
import { isTaken } from '#lib/server/username.ts';
import { isUsername } from '#lib/usernames.ts';

type User = ReturnType<typeof requireUser>;

const profile = (me: User) => ({ username: me.username, name: me.name, image: me.image ?? null, accent: me.accent });

/** The signed-in user, or null. */
export const getMe = query(() => {
	const me = getRequestEvent().locals.user;
	return me ? profile(me) : null;
});

/** The signed-in user, for pages that need one: anyone else is sent to /login. */
export const requireMe = query(() => profile(requireUser()));

/** Changing a username changes every link to that person's splits. */
export const updateUsername = form(
	v.object({ username: v.pipe(v.string(), v.trim(), v.toLowerCase()) }),
	async ({ username }, issue) => {
		const me = requireUser();
		if (username !== me.username) {
			if (!isUsername(username)) invalid(issue.username('Use 3 to 30 letters, digits or hyphens'));
			if (await isTaken(username)) invalid(issue.username('That one is taken'));
			await db.update(user).set({ username }).where(eq(user.id, me.id));
		}
		redirect(303, `/${username}`);
	}
);

export const setAccent = command(v.picklist(ACCENTS), async (accent) => {
	const me = requireUser({ redirect: false });
	await db.update(user).set({ accent }).where(eq(user.id, me.id));
});

import { ORIGIN, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '$app/env/private';
import { dev } from '$app/env';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';
import { pickUsername } from '#lib/server/username.ts';
import { ACCENTS } from '#lib/accents.ts';

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	// Name and picture come from Google; nothing in the app edits them.
	disabledPaths: ['/update-user'],
	database: drizzleAdapter(db, { provider: 'pg' }),
	socialProviders: {
		google: {
			clientId: GOOGLE_CLIENT_ID,
			clientSecret: GOOGLE_CLIENT_SECRET,
			prompt: 'select_account'
		}
	},
	// Google is the only way in. Email and password exists in dev alone, for /dev/login.
	emailAndPassword: { enabled: dev },
	user: {
		additionalFields: {
			// `input: false`: only our own account form writes these. The default only satisfies
			// `required`; the hook below replaces it before the row is written.
			username: { type: 'string', unique: true, input: false, defaultValue: () => crypto.randomUUID() },
			accent: { type: [...ACCENTS], input: false, defaultValue: ACCENTS[0] }
		}
	},
	databaseHooks: {
		user: {
			create: {
				before: async (user) => ({ data: { ...user, username: await pickUsername(user.name, user.email) } })
			}
		}
	},
	plugins: [
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
	]
});

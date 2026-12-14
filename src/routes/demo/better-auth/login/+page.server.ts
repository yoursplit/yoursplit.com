import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import type { PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';


const parseEntry = (input : FormDataEntryValue | null): string =>
	input instanceof File ? input.name : (input ?? '');

export const load: PageServerLoad = (event) => {
	if (event.locals.user) {
		return redirect(302, '/demo/better-auth');
	}
	return {};
};

export const actions: Actions = {
	signInSocial: async (event) => {
		const formData = await event.request.formData();
		const provider = parseEntry(formData.get('provider')) || 'github';
		const callbackURL = parseEntry(formData.get('callbackURL')) || '/demo/better-auth';

		const result = await auth.api.signInSocial({
			body: {
				provider: provider as "github",
				callbackURL
			}
		});

		if (result.url) {
			return redirect(302, result.url);
		}
		return fail(400, { message: 'Social sign-in failed' });
	},
};

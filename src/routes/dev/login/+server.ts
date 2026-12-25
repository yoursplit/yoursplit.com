import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import { auth } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

/**
 * One-click sign-in for local development and tests, so nobody needs Google credentials to
 * run the app: /dev/login?as=alice signs in as alice@yoursplit.test, creating her on first use.
 * `dev` is false in every build, so this route and the password sign-in behind it do not exist
 * in production.
 */
export const GET: RequestHandler = async ({ url }) => {
  if (!dev) error(404, 'Not found');

  const name =
    (url.searchParams.get('as') ?? 'dev').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'dev';
  const body = { email: `${name}@yoursplit.test`, password: 'dev-password' };

  try {
    await auth.api.signInEmail({ body });
  } catch {
    await auth.api.signUpEmail({ body: { ...body, name } });
  }

  redirect(303, '/today');
};

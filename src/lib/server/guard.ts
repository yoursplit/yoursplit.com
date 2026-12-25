import { error, redirect } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';

/**
 * The signed-in user. Call it inside every remote function that needs one: a page-level
 * check does not protect the function behind it.
 *
 * Queries and forms send a visitor to /login. Commands cannot redirect, so they pass
 * `{ redirect: false }` and answer 401.
 */
export function requireUser(options = { redirect: true }) {
  const { locals } = getRequestEvent();
  if (!locals.user) {
    if (options.redirect) redirect(303, '/login');
    error(401, 'Sign in first');
  }
  return locals.user;
}

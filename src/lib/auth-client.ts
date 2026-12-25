import { createAuthClient } from 'better-auth/svelte';

export const authClient = createAuthClient();

// A full page load, so nothing of the signed-in session stays behind in the client (a cached
// query on a page that needs sign-in would otherwise send you on to /login).
export async function signOut() {
  await authClient.signOut();
  location.assign('/');
}

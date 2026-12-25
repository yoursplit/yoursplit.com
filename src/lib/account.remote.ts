import * as v from 'valibot';
import { invalid, redirect } from '@sveltejs/kit';
import { command, form, getRequestEvent, query } from '$app/server';
import { eq } from 'drizzle-orm';
import { ACCENTS } from '#lib/accents.ts';
import { EYES, HEADWEAR, SHOES, type Profile } from '#lib/character.ts';
import { auth } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { requireUser } from '#lib/server/guard.ts';
import { isTaken } from '#lib/server/username.ts';
import { isUsername } from '#lib/usernames.ts';

type User = ReturnType<typeof requireUser>;

function profile({
  username,
  name,
  accent,
  headwear,
  eyes,
  glasses,
  wristbands,
  shoes,
}: User): Profile {
  return { username, name, accent, headwear, eyes, glasses, wristbands, shoes };
}

/** The signed-in user, or null. */
export const getMe = query(() => {
  const me = getRequestEvent().locals.user;
  return me ? profile(me) : null;
});

/** The signed-in user, for pages that need one: anyone else is sent to /login. */
export const requireMe = query(() => profile(requireUser()));

/**
 * Where /login sends you afterwards: `next` when it is a path on this site, otherwise Today.
 * Someone already signed in goes there at once.
 */
export const loginTarget = query(v.string(), (next) => {
  // Resolved against a stand-in origin: anything that lands on another origin is not a path here.
  const url = URL.parse(next, 'http://localhost');
  const local =
    url?.origin === 'http://localhost' &&
    next.startsWith('/') &&
    !url.pathname.startsWith('/login');
  const target = local ? url.pathname + url.search : '/today';
  if (getRequestEvent().locals.user) redirect(303, target);
  return target;
});

// The session in `locals` was read before these changes, so the pages get the new profile
// handed to them rather than a refresh that would read the old one.
function updateMe(me: User) {
  getMe().set(profile(me));
  requireMe().set(profile(me));
}

/** Changing a username changes every link to that person's splits. */
export const updateProfile = form(
  v.object({
    name: v.pipe(
      v.string(),
      v.trim(),
      // A letter or digit, so a name is never blank or only invisible characters.
      v.regex(/[\p{L}\p{N}]/u, 'Enter a name'),
      v.maxLength(60, 'Use up to 60 characters'),
    ),
    username: v.pipe(v.string(), v.trim(), v.toLowerCase()),
  }),
  async ({ name, username }, issue) => {
    const me = requireUser();
    if (username !== me.username) {
      if (!isUsername(username)) invalid(issue.username('Use 3 to 30 letters, digits or hyphens'));
      if (await isTaken(username)) invalid(issue.username('That one is taken'));
    }
    await db.update(user).set({ name, username }).where(eq(user.id, me.id));
    updateMe({ ...me, name, username });
    return { saved: true };
  },
);

export const setAccent = command(v.picklist(ACCENTS), async (accent) => {
  const me = requireUser({ redirect: false });
  await db.update(user).set({ accent }).where(eq(user.id, me.id));
  updateMe({ ...me, accent });
});

export const saveCharacter = command(
  v.object({
    accent: v.picklist(ACCENTS),
    headwear: v.picklist(HEADWEAR),
    eyes: v.picklist(EYES),
    glasses: v.boolean(),
    wristbands: v.boolean(),
    shoes: v.picklist(SHOES),
  }),
  async (character) => {
    const me = requireUser({ redirect: false });
    await db.update(user).set(character).where(eq(user.id, me.id));
    updateMe({ ...me, ...character });
  },
);

/**
 * Deletes the signed-in user. Sessions, sign-in accounts, splits and follows go with the row
 * (the schema cascades), and signing out afterwards expires the session cookie.
 */
export const deleteAccount = command(async () => {
  const me = requireUser({ redirect: false });
  await db.delete(user).where(eq(user.id, me.id));
  await auth.api.signOut({ headers: getRequestEvent().request.headers });
});

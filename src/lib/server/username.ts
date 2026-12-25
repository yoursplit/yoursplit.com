import { eq } from 'drizzle-orm';
import { db } from './db/index.ts';
import { user } from './db/schema.ts';
import { isUsername, slugify } from '../usernames.ts';

export const isTaken = async (username: string) =>
  (await db.select({ id: user.id }).from(user).where(eq(user.username, username)).limit(1)).length >
  0;

/** A free username for a new account, from the name Google gives us. Editable later in /account. */
export async function pickUsername(name: string, email: string) {
  let base = slugify(name, 24);
  if (base.length < 3) base = slugify(email.split('@')[0], 24);
  if (base.length < 3) base = 'lifter';

  for (let n = 1; n <= 20; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (isUsername(candidate) && !(await isTaken(candidate))) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 5)}`;
}

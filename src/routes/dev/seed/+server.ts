import { dev } from '$app/env';
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { auth } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { currentSplit, split, user } from '#lib/server/db/schema.ts';
import { trainingDays, type Day } from '#lib/split.ts';
import { slugify } from '#lib/usernames.ts';
import type { RequestHandler } from './$types';

/** Sample data for local development: opening /dev/seed fills an empty database with a few splits. */

// Counted, not random: a Worker may not make random values while a module loads.
let exercises = 0;

const day = (title: string, ...lifts: [name: string, sets: number, reps: string][]): Day => ({
  title,
  exercises: lifts.map(([name, sets, reps]) => ({ id: `seed-${exercises++}`, name, sets, reps })),
});

const rest = day('');
const push = day(
  'Push',
  ['Bench press', 4, '6-8'],
  ['Overhead press', 3, '8-10'],
  ['Incline dumbbell press', 3, '8-12'],
  ['Lateral raise', 4, '12-15'],
  ['Triceps pushdown', 3, '10-12'],
);
const pull = day(
  'Pull',
  ['Deadlift', 3, '5'],
  ['Pull-up', 4, '6-10'],
  ['Barbell row', 3, '8-10'],
  ['Face pull', 3, '12-15'],
  ['Barbell curl', 3, '10-12'],
);
const legs = day(
  'Legs',
  ['Squat', 4, '5-8'],
  ['Romanian deadlift', 3, '8-10'],
  ['Leg press', 3, '10-12'],
  ['Leg curl', 3, '10-12'],
  ['Calf raise', 4, '12-15'],
);
const upper = day(
  'Upper',
  ['Bench press', 4, '6-8'],
  ['Barbell row', 4, '6-8'],
  ['Overhead press', 3, '8-10'],
  ['Lat pulldown', 3, '10-12'],
  ['Dumbbell curl', 2, '12'],
);
const lower = day(
  'Lower',
  ['Squat', 4, '6-8'],
  ['Romanian deadlift', 3, '8-10'],
  ['Walking lunge', 3, '12'],
  ['Calf raise', 3, '15'],
);
const full = day(
  'Full body',
  ['Squat', 3, '5'],
  ['Bench press', 3, '5'],
  ['Barbell row', 3, '5'],
  ['Plank', 3, '45s'],
);
const arms = day(
  'Shoulders and arms',
  ['Overhead press', 4, '8'],
  ['Lateral raise', 4, '12'],
  ['Barbell curl', 3, '10'],
  ['Skull crusher', 3, '10'],
);

/** Each person's splits, with how many followers to give each one. */
const people: { name: string; splits: [name: string, days: Day[], followers: number][] }[] = [
  {
    name: 'Sam Lifts',
    splits: [
      ['6 day PPL for hypertrophy', [push, pull, legs, push, pull, legs, rest], 4],
      ['Upper lower 4 day', [upper, lower, rest, upper, lower, rest, rest], 2],
    ],
  },
  {
    name: 'Maya Okafor',
    splits: [
      ['Full body 3 day', [full, rest, full, rest, full, rest, rest], 3],
      ['Legs focus', [legs, upper, rest, legs, upper, legs, rest], 1],
    ],
  },
  {
    name: 'Jonas Berg',
    splits: [
      ['Arnold split', [upper, arms, legs, upper, arms, legs, rest], 1],
      ['Weekend warrior', [rest, rest, rest, rest, rest, full, full], 0],
    ],
  },
];

async function signUp(name: string) {
  const email = `${slugify(name)}@yoursplit.test`;
  await auth.api.signUpEmail({ body: { email, password: 'dev-password', name } });
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  return row.id;
}

export const GET: RequestHandler = async () => {
  if (!dev) error(404, 'Not found');
  if ((await db.$count(split)) > 0) return Response.json({ seeded: false });

  // A few accounts that only follow, so the follower counts are not all zero.
  const fans: string[] = [];
  for (let i = 1; i <= 11; i++) fans.push(await signUp(`Lifter ${i}`));

  for (const person of people) {
    const userId = await signUp(person.name);
    for (const [name, days, followers] of person.splits) {
      const [{ id }] = await db
        .insert(split)
        .values({ userId, slug: slugify(name), name, days, trainingDays: trainingDays(days) })
        .returning({ id: split.id });
      const rows = fans.splice(0, followers).map((fan) => ({ userId: fan, splitId: id }));
      if (rows.length) await db.insert(currentSplit).values(rows);
    }
  }

  return Response.json({ seeded: true });
};

import * as v from 'valibot';
import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query, requested } from '$app/server';
import { and, desc, eq, gt, ilike, like, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { currentSplit, savedSplit, split, user } from '#lib/server/db/schema.ts';
import { requireUser } from '#lib/server/guard.ts';
import { SplitSchema, trainingDays } from '#lib/split.ts';
import { slugify } from '#lib/usernames.ts';

const owner = {
	username: user.username, name: user.name, accent: user.accent,
	headwear: user.headwear, eyes: user.eyes, glasses: user.glasses, wristbands: user.wristbands, shoes: user.shoes
};

/** How many people follow a split. */
const followers = db.$count(currentSplit, eq(currentSplit.splitId, split.id));

const following = (userId: string) =>
	db.$count(currentSplit, and(eq(currentSplit.userId, userId), eq(currentSplit.splitId, split.id)));

const card = {
	id: split.id,
	slug: split.slug,
	name: split.name,
	days: split.days,
	followers
};

/** One split, for its public page and its editor. */
export const getSplit = query(
	v.object({ username: v.string(), slug: v.string() }),
	async ({ username, slug }) => {
		const me = getRequestEvent().locals.user;
		const [row] = await db
			.select({
				...card, userId: split.userId, owner,
				...(me && {
					following: following(me.id),
					saved: db.$count(savedSplit, and(eq(savedSplit.userId, me.id), eq(savedSplit.splitId, split.id)))
				})
			})
			.from(split)
			.innerJoin(user, eq(split.userId, user.id))
			.where(and(eq(user.username, username), eq(split.slug, slug)))
			.limit(1);
		if (!row) error(404, 'Split not found');

		const { userId, ...rest } = row;
		return { ...rest, mine: me?.id === userId, following: !!row.following, saved: !!row.saved };
	}
);

/** Private bookmarks, newest first. Always show the creator's latest version. */
export const getSavedSplits = query(async () => {
	const me = requireUser();
	return db
		.select({ ...card, owner, following: following(me.id) })
		.from(savedSplit)
		.innerJoin(split, eq(savedSplit.splitId, split.id))
		.innerJoin(user, eq(split.userId, user.id))
		.where(eq(savedSplit.userId, me.id))
		.orderBy(desc(savedSplit.savedAt), desc(split.id));
});

export const setBookmark = command(
	v.object({ id: v.pipe(v.string(), v.uuid()), saved: v.boolean() }),
	async ({ id, saved }) => {
		const me = requireUser({ redirect: false });
		if (saved) {
			if ((await db.$count(split, eq(split.id, id))) === 0) error(404, 'Split not found');
			await db.insert(savedSplit).values({ userId: me.id, splitId: id }).onConflictDoNothing();
		} else {
			await db.delete(savedSplit).where(and(eq(savedSplit.userId, me.id), eq(savedSplit.splitId, id)));
		}
		await Promise.all([requested(getSplit, 1).refreshAll(), getSavedSplits().refresh()]);
	}
);

/** A person and their splits, for /[username]. */
export const getProfile = query(v.string(), async (username) => {
	const [person] = await db
		.select({ id: user.id, ...owner })
		.from(user)
		.where(eq(user.username, username))
		.limit(1);
	if (!person) error(404, 'Nobody here by that name');

	const splits = await db.select(card).from(split).where(eq(split.userId, person.id)).orderBy(desc(split.updatedAt));

	const { id, ...rest } = person;
	return { ...rest, splits, mine: getRequestEvent().locals.user?.id === id };
});

const PAGE = 12;

/** Public splits, most followed first, then newest. */
export const browse = query(
	v.object({
		search: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(60)), ''),
		/** Training days per week; omit for all. */
		days: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(7))),
		page: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100)), 0)
	}),
	async ({ search, days, page }) => {
		const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
		const rows = await db
			.select({ ...card, owner })
			.from(split)
			.innerJoin(user, eq(split.userId, user.id))
			.where(
				and(
					search ? ilike(split.name, pattern) : undefined,
					// a week with nothing in it is not worth showing
					days ? eq(split.trainingDays, days) : gt(split.trainingDays, 0)
				)
			)
			.orderBy(desc(followers), desc(split.createdAt), desc(split.id))
			.limit(PAGE + 1)
			.offset(page * PAGE);

		return { splits: rows.slice(0, PAGE), more: rows.length > PAGE };
	}
);

/** The split the signed-in user follows, for Today and the workout. */
export const getToday = query(async () => {
	const me = requireUser();
	const [row] = await db
		.select({ ...card, owner })
		.from(currentSplit)
		.innerJoin(split, eq(currentSplit.splitId, split.id))
		.innerJoin(user, eq(split.userId, user.id))
		.where(eq(currentSplit.userId, me.id))
		.limit(1);
	return row ?? null;
});

/** A slug this user has not used: "push-pull-legs", then "push-pull-legs-2". */
async function freeSlug(userId: string, name: string) {
	const base = slugify(name) || 'split';
	const rows = await db
		.select({ slug: split.slug })
		.from(split)
		.where(and(eq(split.userId, userId), or(eq(split.slug, base), like(split.slug, `${base}-%`))));
	const taken = new Set(rows.map((row) => row.slug));

	let slug = base;
	for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
	return slug;
}

/** Enough for anyone, and a ceiling on what one account can store. */
const MAX_SPLITS = 50;

/**
 * Create a split, or replace one you own when `id` is given. The whole week is one document,
 * so an edit is a single statement. A rename keeps the slug: shared links stay good.
 */
export const saveSplit = command(
	v.object({ id: v.optional(v.pipe(v.string(), v.uuid())), ...SplitSchema.entries }),
	async ({ id, name, days }) => {
		const me = requireUser({ redirect: false });
		const values = { name, days, trainingDays: trainingDays(days) };

		if (id) {
			const [saved] = await db
				.update(split)
				.set({ ...values, updatedAt: new Date() })
				.where(and(eq(split.id, id), eq(split.userId, me.id)))
				.returning({ slug: split.slug });
			if (!saved) error(404, 'Split not found');
			return { username: me.username, slug: saved.slug };
		}

		if ((await db.$count(split, eq(split.userId, me.id))) >= MAX_SPLITS) {
			error(400, `You can have up to ${MAX_SPLITS} splits`);
		}

		const created = { ...values, id: crypto.randomUUID(), userId: me.id, slug: await freeSlug(me.id, name) };
		await db.batch([
			db.insert(split).values(created),
			// Your first split is the one you follow.
			db.insert(currentSplit).values({ userId: me.id, splitId: created.id }).onConflictDoNothing()
		]);
		return { username: me.username, slug: created.slug };
	}
);

export const deleteSplit = command(v.pipe(v.string(), v.uuid()), async (id) => {
	const me = requireUser({ redirect: false });
	const deleted = await db
		.delete(split)
		.where(and(eq(split.id, id), eq(split.userId, me.id)))
		.returning({ id: split.id });
	if (!deleted.length) error(404, 'Split not found');
});

/** Follow a split, yours or anyone's: it becomes your Today. */
export const followSplit = command(v.pipe(v.string(), v.uuid()), async (id) => {
	const me = requireUser({ redirect: false });
	const [exists, previous] = await Promise.all([db.$count(split, eq(split.id, id)), getToday()]);
	if (!exists) error(404, 'Split not found');
	await db
		.insert(currentSplit)
		.values({ userId: me.id, splitId: id })
		.onConflictDoUpdate({ target: currentSplit.userId, set: { splitId: id } });

	// Switching back from Saved can reuse the previous split's cached "In use" state.
	if (previous && previous.id !== id) {
		await getSplit({ username: previous.owner.username, slug: previous.slug }).refresh();
	}
	await Promise.all([requested(getSplit, 1).refreshAll(), getSavedSplits().refresh(), getToday().refresh()]);
});

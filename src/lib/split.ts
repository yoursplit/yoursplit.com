import * as v from 'valibot';

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

const ExerciseSchema = v.object({
	/** Stable across edits, so workout progress kept in the browser survives a reorder. */
	id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(36)),
	name: v.pipe(v.string(), v.trim(), v.nonEmpty('Name the lift'), v.maxLength(60)),
	sets: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(20)),
	/** Free text: "8", "6-8", "AMRAP", "30s". */
	reps: v.pipe(v.string(), v.trim(), v.nonEmpty('Add reps'), v.maxLength(12))
});

/** A day with no exercises is a rest day. */
const DaySchema = v.object({
	title: v.pipe(v.string(), v.trim(), v.maxLength(40)),
	exercises: v.pipe(
		v.array(ExerciseSchema),
		v.maxLength(20),
		// lists are keyed by id
		v.check((exercises) => new Set(exercises.map((exercise) => exercise.id)).size === exercises.length)
	)
});

/** A split is a name and a week: always seven days, Monday first. */
export const SplitSchema = v.object({
	name: v.pipe(v.string(), v.trim(), v.nonEmpty('Name your split'), v.maxLength(60)),
	days: v.pipe(v.array(DaySchema), v.length(7))
});

export type Exercise = v.InferOutput<typeof ExerciseSchema>;
export type Day = v.InferOutput<typeof DaySchema>;

export const emptyWeek = (): Day[] => WEEKDAYS.map(() => ({ title: '', exercises: [] }));

export const trainingDays = (days: Day[]) => days.filter((day) => day.exercises.length > 0).length;

export const totalSets = (day: Day) => day.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);

/** The index of the week's heaviest day (most sets); the first day when the week is empty. */
export const heaviest = (days: Day[]) =>
	days.reduce((best, day, i) => (totalSets(day) > totalSets(days[best]) ? i : best), 0);

/** What to call a day: its title, or what kind of day it is. */
export const dayName = (day: Day) => day.title || (day.exercises.length ? 'Training' : 'Rest');

/** The next day with exercises after `from`, wrapping round the week; undefined when no other day trains. */
export const nextTrainingDay = (days: Day[], from: number) =>
	[1, 2, 3, 4, 5, 6].map((step) => (from + step) % 7).find((i) => days[i].exercises.length > 0);

/** "lift" for one, "lifts" otherwise. */
export const plural = (count: number, word: string) => (count === 1 ? word : `${word}s`);

/** "4×6-8": the one compact target a row shows. */
export const target = (exercise: Exercise) => `${exercise.sets}×${exercise.reps}`;

/** Today as an index into a week that starts on Monday. Uses the clock where it runs. */
export const todayIndex = () => (new Date().getDay() + 6) % 7;

import * as v from 'valibot';

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const exerciseFields = {
  /** Stable across edits, so workout progress kept in the browser survives a reorder. */
  id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(36)),
  name: v.pipe(v.string(), v.trim(), v.nonEmpty('Name the exercise'), v.maxLength(60)),
  sets: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(20)),
};

const ExerciseSchema = v.variant('unit', [
  v.object({
    ...exerciseFields,
    // Keep existing free-text targets like "6-8", "AMRAP" and "30s" exactly as entered.
    unit: v.optional(v.undefined()),
    reps: v.pipe(v.string(), v.trim(), v.nonEmpty('Add reps'), v.maxLength(12)),
  }),
  v.object({
    ...exerciseFields,
    unit: v.picklist(['sec', 'min']),
    amount: v.pipe(
      v.number('Enter a time'),
      v.integer('Use whole seconds or minutes'),
      v.minValue(1, 'Enter at least 1'),
      v.maxValue(9999, 'Enter at most 9999'),
    ),
  }),
  v.object({
    ...exerciseFields,
    unit: v.picklist(['m', 'km', 'mi']),
    amount: v.pipe(
      v.number('Enter a number'),
      v.minValue(0.001, 'Enter at least 0.001'),
      v.maxValue(999999, 'Enter at most 999999'),
      v.check((n) => Number(n.toFixed(3)) === n, 'Use at most three decimal places'),
    ),
  }),
]);

/** A day with no exercises is a rest day. */
const DaySchema = v.object({
  title: v.pipe(v.string(), v.trim(), v.maxLength(40)),
  exercises: v.pipe(
    v.array(ExerciseSchema),
    v.maxLength(20),
    // lists are keyed by id
    v.check(
      (exercises) => new Set(exercises.map((exercise) => exercise.id)).size === exercises.length,
    ),
  ),
});

/** A split is a name and a week: always seven days, Monday first. */
export const SplitSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty('Name your split'), v.maxLength(60)),
  days: v.pipe(v.array(DaySchema), v.length(7)),
});

export type Exercise = v.InferOutput<typeof ExerciseSchema>;
export type Day = v.InferOutput<typeof DaySchema>;

export const emptyWeek = (): Day[] => WEEKDAYS.map(() => ({ title: '', exercises: [] }));

export const trainingDays = (days: Day[]) => days.filter((day) => day.exercises.length > 0).length;

export const totalSets = (day: Day) =>
  day.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);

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

export const perSet = (exercise: Exercise) =>
  exercise.unit ? `${exercise.amount ?? '…'} ${exercise.unit}` : exercise.reps;

/** A single run reads "5 km", intervals read "4×400 m". */
export const target = (exercise: Exercise) =>
  exercise.unit && exercise.sets === 1 ? perSet(exercise) : `${exercise.sets}×${perSet(exercise)}`;

/** On the routine's second line, only bare counts and ranges need a reps label. */
export function routineTarget(exercise: Exercise) {
  const value = perSet(exercise);
  const reps = /^\d+(?:\s*[–-]\s*\d+)?$/.test(value) ? ` ${plural(Number(value), 'rep')}` : '';
  return `${exercise.sets} ${plural(exercise.sets, 'set')} · ${value}${reps}`;
}

/** Today as an index into a week that starts on Monday. Uses the clock where it runs. */
export const todayIndex = () => (new Date().getDay() + 6) % 7;

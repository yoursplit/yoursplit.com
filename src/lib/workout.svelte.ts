import type { Exercise } from '#lib/split.ts';

/** Seconds of rest after a set. */
export const REST = 90;

type Progress = {
  started: number;
  /** Sets done, by exercise id. Ids no longer in the day are ignored. */
  done: Record<string, number>;
  /** The lift last ticked or picked: it stays on screen while its rest runs. */
  at: string | null;
  /** Running sets have a deadline. Paused sets keep the remaining milliseconds. */
  timer?: { total: number; ends: number } | { total: number; remaining: number };
  rest: { ends: number; total: number } | null;
  finished: number | null;
};

const PREFIX = 'workout:';

/**
 * Today's workout, kept in this browser only: one localStorage entry per split and local date, so a
 * reload or a locked phone resumes where it was and tomorrow starts clean. Create it in the browser.
 */
export class Workout {
  progress = $state<Progress | null>(null);
  readonly exercises: Exercise[];
  #key: string;

  constructor(splitId: string, exercises: Exercise[]) {
    const now = new Date();
    this.#key = `${PREFIX}${splitId}:${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    this.exercises = exercises;
    this.progress = read(this.#key);
    const p = this.progress;
    // The split may have changed while the workout was closed.
    if (
      p?.timer &&
      (p.at !== exercises[this.current]?.id || p.timer.total !== this.duration || this.allDone)
    ) {
      delete p.timer;
      this.#save();
    }
    this.advance(now.getTime());
  }

  /** Ended with the last set, or early. */
  get finished() {
    return !!this.progress?.finished;
  }

  doneOf(exercise: Exercise) {
    return Math.min(this.progress?.done[exercise.id] ?? 0, exercise.sets);
  }

  get total() {
    return this.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  }

  get doneSets() {
    return this.exercises.reduce((sum, exercise) => sum + this.doneOf(exercise), 0);
  }

  get allDone() {
    return this.doneSets === this.total;
  }

  /** The lift on screen: the one just ticked while its rest runs, else the next unfinished one. */
  get current() {
    const at = Math.max(
      0,
      this.exercises.findIndex((exercise) => exercise.id === this.progress?.at),
    );
    if (this.progress?.rest && this.exercises[at]?.id === this.progress.at) return at;
    const next = this.#unfinishedFrom(at);
    return next === -1 ? at : next;
  }

  /** The lift the next set belongs to, or -1 when every set is done. */
  get next() {
    return this.#unfinishedFrom(this.current);
  }

  #unfinishedFrom(start: number) {
    for (let k = 0; k < this.exercises.length; k++) {
      const i = (start + k) % this.exercises.length;
      if (this.doneOf(this.exercises[i]) < this.exercises[i].sets) return i;
    }
    return -1;
  }

  start() {
    if (this.progress) return;
    this.progress = { started: Date.now(), done: {}, at: null, rest: null, finished: null };
    this.#save();
    // earlier days are over
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && key !== this.#key) localStorage.removeItem(key);
    }
  }

  /** Time per set, in seconds. Reps and distance are marked manually. */
  get duration() {
    const exercise = this.exercises[this.current];
    if (exercise?.unit === 'min') return exercise.amount * 60;
    return exercise?.unit === 'sec' ? exercise.amount : 0;
  }

  toggleTimer() {
    const p = this.progress;
    const total = this.duration;
    if (!p || p.rest || p.finished || this.allDone || !total) return;
    const now = Date.now();
    p.at = this.exercises[this.current].id;
    if (p.timer && 'ends' in p.timer) {
      if (now >= p.timer.ends) return this.advance(now);
      p.timer = { total, remaining: p.timer.ends - now };
    } else {
      p.timer = { total, ends: now + (p.timer?.remaining ?? total * 1000) };
    }
    this.#save();
  }

  /** Catch up after sleep or reload. Rest starts when the set ended, and never starts another set. */
  advance(now: number) {
    const p = this.progress;
    if (!p) return;
    if (p.timer && 'ends' in p.timer && now >= p.timer.ends) {
      this.mark(this.current, this.doneOf(this.exercises[this.current]), p.timer.ends);
    }
    if (p.rest && now >= p.rest.ends) this.endRest();
  }

  /** Tapping a lift's set: an empty one fills up to it, a done one empties from it. True when sets were added. */
  mark(lift: number, set: number, at = Date.now()) {
    const p = this.progress;
    const exercise = this.exercises[lift];
    if (!p || !exercise || p.finished || set >= exercise.sets) return false;
    delete p.timer;
    const was = this.doneOf(exercise);
    p.done[exercise.id] = set < was ? set : set + 1;
    p.at = exercise.id;
    const added = set >= was;
    p.rest = added && !this.allDone ? { ends: at + REST * 1000, total: REST } : null;
    // the last set ends the workout, so its time stops there
    if (this.allDone) p.finished = at;
    this.#save();
    return added;
  }

  /** Tick the next set of the lift on screen. */
  tick() {
    if (this.progress?.rest) return false;
    return this.mark(this.current, this.doneOf(this.exercises[this.current]));
  }

  addRest(seconds: number) {
    const rest = this.progress?.rest;
    if (!rest) return;
    rest.ends += seconds * 1000;
    rest.total = Math.max(rest.total, Math.ceil((rest.ends - Date.now()) / 1000));
    this.#save();
  }

  endRest() {
    if (!this.progress?.rest) return;
    this.progress.rest = null;
    this.#save();
  }

  /** Go to another lift (the machine is taken). */
  pick(lift: number) {
    const exercise = this.exercises[lift];
    if (!this.progress || !exercise || this.doneOf(exercise) >= exercise.sets) return;
    if (this.progress.at !== exercise.id) delete this.progress.timer;
    this.progress.at = exercise.id;
    this.progress.rest = null;
    this.#save();
  }

  finish() {
    if (!this.progress || this.progress.finished) return;
    this.progress.finished = Date.now();
    delete this.progress.timer;
    this.progress.rest = null;
    this.#save();
  }

  #save() {
    try {
      localStorage.setItem(this.#key, JSON.stringify(this.progress));
    } catch {
      // storage is full or off: progress holds for this visit
    }
  }
}

function read(key: string): Progress | null {
  try {
    const progress = JSON.parse(localStorage.getItem(key) ?? 'null');
    return typeof progress?.started === 'number' ? progress : null;
  } catch {
    return null;
  }
}

/** "1:09" */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

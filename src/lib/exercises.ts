// Suggestions only. A saved lift keeps its own name, even if this list changes.
export const exercises = [
	'Back Squat',
	'Barbell Curl',
	'Barbell Row',
	'Bench Press',
	'Biceps Curl',
	'Bodyweight Squat',
	'Bulgarian Split Squat',
	'Cable Curl',
	'Cable Fly',
	'Cable Row',
	'Calf Raise',
	'Chest Press',
	'Chin-up',
	'Close-Grip Bench Press',
	'Crunch',
	'Dead Bug',
	'Deadlift',
	'Decline Bench Press',
	'Dip',
	'Dumbbell Bench Press',
	'Dumbbell Curl',
	'Dumbbell Fly',
	'Dumbbell Row',
	'Dumbbell Shoulder Press',
	'EZ-Bar Curl',
	'Face Pull',
	'Farmer’s Carry',
	'Front Raise',
	'Front Squat',
	'Glute Bridge',
	'Goblet Squat',
	'Hack Squat',
	'Hammer Curl',
	'Hanging Leg Raise',
	'Hip Thrust',
	'Incline Bench Press',
	'Incline Curl',
	'Incline Dumbbell Press',
	'Incline Press',
	'Kettlebell Swing',
	'Lat Pulldown',
	'Lateral Raise',
	'Leg Curl',
	'Leg Extension',
	'Leg Press',
	'Lunge',
	'Mountain Climber',
	'Overhead Press',
	'Pec Deck',
	'Pendlay Row',
	'Plank',
	'Preacher Curl',
	'Pull-up',
	'Push-up',
	'Reverse Fly',
	'Reverse Lunge',
	'Romanian Deadlift',
	'Shoulder Press',
	'Shrug',
	'Side Plank',
	'Sit-up',
	'Skull Crusher',
	'Split Squat',
	'Squat',
	'Step-up',
	'Sumo Deadlift',
	'T-Bar Row',
	'Trap Bar Deadlift',
	'Triceps Extension',
	'Triceps Pushdown',
	'Walking Lunge'
] as const;

export type ExerciseName = (typeof exercises)[number];

const normalize = (text: string) => text.toLowerCase().replace(/[\s'’-]/g, '');

/** Only complete names get a demo. A custom lift may contain the name of a different exercise. */
export function exerciseName(text: string) {
	const key = normalize(text);
	return exercises.find((name) => normalize(name) === key);
}

export function suggestions(text: string) {
	const query = normalize(text);
	const matches = exercises.filter((name) => normalize(name).includes(query));
	return matches.sort((a, b) => Number(normalize(b).startsWith(query)) - Number(normalize(a).startsWith(query)));
}

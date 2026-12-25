import type { ExerciseName } from '../exercises.ts';

// Start on a readable pose even when the viewer has reduced motion enabled.
export function startTime(name: ExerciseName | 'rest'): number {
  if (/Running|Jogging|Sprinting|Treadmill Run|Walking$|Skater Jump|Jump Rope/.test(name))
    return 0.38;
  if (name === 'Jumping Jacks') return 0.46;
  if (/Burpee|Bird Dog|High Knees|Butt Kicks|Cycling/.test(name)) return 0.25;
  return 0.16;
}

export function startAngle(name: ExerciseName | 'rest'): number {
  if (name === 'rest') return -0.82;
  if (
    /Jumping Jacks|Skater Jump|Cable Lateral Raise|Hip Adduction|Hip Abduction|Lateral Lunge|Upright Row|Arnold Press/.test(
      name,
    )
  )
    return -0.29;
  if (
    /Run|Walking$|Jogging|Sprinting|Cycling|Incline Walk|Rowing Machine|Bird Dog|Burpee|Leg Raise|Back Extension|Kickback/.test(
      name,
    )
  )
    return -1.21;
  if (/Dead Hang|Jump Rope|Russian Twist|Sumo Squat/.test(name)) return -0.52;
  if (name === 'Side Plank') return 1.28;
  if (name === 'Dumbbell Row') return 1.1;
  if (name.includes('Bench Press') || name.startsWith('Incline') || name === 'Skull Crusher')
    return -1.08;
  if (/Fly|Raise|Curl|Pull-up|Press|Shrug|Carry|Squat/.test(name)) return -0.66;
  return -0.99;
}

// Milliseconds for a complete loop, including both steps for alternating exercises.
export const cycleMs: Partial<Record<ExerciseName, number>> = {
  Walking: 1280,
  'Incline Walk': 1460,
  Jogging: 1050,
  Running: 880,
  Sprinting: 690,
  'Treadmill Run': 910,
  Cycling: 1150,
  'Rowing Machine': 2880,
  Elliptical: 1560,
  'Stair Climber': 1670,
  'Jump Rope': 685,
  'Jumping Jacks': 1230,
  'High Knees': 820,
  'Butt Kicks': 875,
  'Skater Jump': 1650,
  'Jump Squat': 1580,
  Burpee: 3850,
  'Flutter Kicks': 1120,
  'Mountain Climber': 1240,
  'Bicycle Crunch': 2750,
  'Russian Twist': 2520,
  'Farmer’s Carry': 1500,
  'Bird Dog': 5450,
};

// A short description is also available when WebGL is unavailable.
export const details: Record<ExerciseName, string> = {
  'Arnold Press':
    'Start with the weights in front of your shoulders, palms facing you. Open your elbows and rotate your palms forward as you press up.',
  'Back Extension':
    'Brace your feet and rest your hips on the pad. Hinge down and lift your torso until it lines up with your legs.',
  'Back Squat':
    'Set the bar across your upper back. Brace, squat with your knees tracking over your toes, then stand through your whole foot.',
  'Barbell Curl': 'Keep your upper arms by your sides as you curl the bar toward your shoulders.',
  'Barbell Row': 'Hinge forward and hold that angle as you draw the bar toward your lower ribs.',
  'Bench Dip':
    'Support yourself on the edge of a bench. Keep your hips close as you bend and straighten your elbows.',
  'Bench Press':
    'Plant both feet. Lower the bar toward your chest with wrists over elbows, then press back up over your shoulders.',
  'Biceps Curl': 'Curl the dumbbells with your palms up, keeping your elbows close to your sides.',
  'Bicycle Crunch':
    'Lift your shoulders and turn toward one bent knee as the other leg extends. Alternate sides.',
  'Bird Dog':
    'Start on hands and knees. Reach one arm forward and the opposite leg back, keeping your hips level. Alternate sides.',
  'Bodyweight Squat':
    'Sit back and down with your feet planted. Keep your knees in line with your toes.',
  'Bulgarian Split Squat':
    'Support your back foot on the bench. Lower your back knee toward the floor, then drive through your front foot.',
  Burpee:
    'Squat down, plant your hands and jump your feet back. Lower into a push-up, press up, jump your feet under you and spring upward.',
  'Butt Kicks':
    'Jog in place and lift each heel toward the back of your thigh. Keep your knees pointing down.',
  'Cable Curl': 'Face the low pulley and bend your elbows to bring the handles up.',
  'Cable Fly':
    'Keep a soft bend in your elbows as you bring the handles together in front of your chest.',
  'Cable Lateral Raise':
    'Stand beside a low pulley. With a slight bend in your outside arm, lift the handle out to shoulder height. Switch sides after the set.',
  'Cable Row':
    'Sit tall. Draw your elbows back alongside your ribs and pull the handle toward your waist. Reach forward with control.',
  'Calf Raise': 'Rise onto the balls of your feet, pause, then lower your heels.',
  'Chest Press': 'Keep your back against the pad and press the handles forward from chest height.',
  'Chest-Supported Row':
    'Rest your chest on the incline bench. Pull the dumbbells toward your sides, then let your arms extend.',
  'Chin-up':
    'Start with arms extended and palms toward you. Pull your chin clear of the bar, then lower with control.',
  'Close-Grip Bench Press':
    'Grip just outside shoulder width. Lower the bar toward your lower chest with elbows near your sides, then press up.',
  Crunch: 'Lift your shoulders by drawing your ribs toward your hips. Keep your lower back down.',
  Cycling:
    'Stay seated with a soft bend in the knee at the bottom. Turn the pedals in smooth circles.',
  'Dead Bug':
    'Extend the opposite arm and leg together, keeping your lower back against the floor. Alternate sides.',
  'Dead Hang':
    'Hang from the bar with your arms long and feet off the floor. Keep your body still and breathe.',
  Deadlift:
    'Start with the bar over midfoot. Brace and push through your feet, keeping the bar close. Hinge and bend your knees to set it down.',
  'Decline Bench Press':
    'On a decline bench with your legs secured, lower the bar to your lower chest and press up.',
  'Decline Push-up':
    'Place your toes on a bench. Lower your chest toward the floor and press up with your body in a straight line.',
  'Diamond Push-up':
    'Bring your hands close together below your chest. Keep elbows near your sides as you lower and press up.',
  Dip: 'Support yourself above the bars. Lower with control to a comfortable depth, then press back up with your feet clear of the floor.',
  'Dumbbell Bench Press':
    'Keep your wrists over your elbows. Lower the weights beside your chest, then press them up together.',
  'Dumbbell Curl': 'Keep your torso still and curl both dumbbells toward your shoulders.',
  'Dumbbell Fly':
    'Open your arms in a wide arc with elbows slightly bent, then bring the weights together.',
  'Dumbbell Lunge':
    'Hold dumbbells at your sides. Step forward, lower the rear knee and push back to standing.',
  'Dumbbell Pullover':
    'Lie on a bench with one dumbbell above your chest. Keep your elbows soft as you lower it behind your head and bring it back.',
  'Dumbbell Romanian Deadlift':
    'Keep your knees soft and hinge at the hips. Slide the weights down beside your legs and stand tall.',
  'Dumbbell Row':
    'Brace one hand and knee on a bench. Pull the dumbbell toward your hip, then switch sides after the set.',
  'Dumbbell Shoulder Press':
    'Sit tall with the weights above your elbows. Press overhead, then lower to shoulder height with control.',
  'Dumbbell Squat':
    'Hold a weight at each side. Squat with your feet planted and stand with the weights beside your legs.',
  Elliptical:
    'Keep both feet on the pedals. Glide through the stride while pushing and pulling the opposite handles.',
  'EZ-Bar Curl':
    'Grip the angled sections of the bar. Bend your elbows without rocking your torso.',
  'Face Pull': 'Pull the rope toward your face, separating the ends as your elbows move out.',
  'Farmer’s Carry':
    'Walk tall with a weight in each hand. Keep your steps steady and the weights close.',
  'Flutter Kicks': 'Keep your lower back down and alternate small kicks with your legs extended.',
  'Front Raise': 'Lift the weights in front of you to shoulder height, then lower slowly.',
  'Front Squat':
    'Rest the bar on the front of your shoulders. Cross your arms to steady it and keep your elbows high as you squat.',
  'Glute Bridge':
    'Keep your head and shoulders down. Press through your feet until your shoulders, hips and knees line up.',
  'Glute Kickback':
    'Start on hands and knees. Keep one knee bent and lift that heel toward the ceiling without twisting your hips. Repeat on the other side.',
  'Goblet Squat': 'Keep the weight close to your chest as you squat down and stand back up.',
  'Good Morning':
    'With the bar on your upper back, soften your knees and hinge forward at the hips. Keep your back steady as you stand.',
  'Hack Squat':
    'Plant both feet on the platform. Keep your back against the pad as you lower the sled and press back up.',
  'Hammer Curl':
    'Keep your palms facing each other and elbows close. Curl the weights with thumbs leading, then lower with control.',
  'Hanging Knee Raise':
    'Hang with straight arms. Bend your knees and draw them toward your chest, then lower without swinging.',
  'Hanging Leg Raise':
    'Hang with arms extended. Raise your legs in front of you and lower them with control, keeping your torso still.',
  'High Knees':
    'Run in place, bringing each knee toward hip height as the opposite arm swings forward.',
  'Hip Abduction':
    'Sit with pads outside your knees. Press your legs apart and return with control.',
  'Hip Adduction':
    'Start with your legs apart and pads inside your knees. Draw your thighs together, then open slowly.',
  'Hip Thrust': 'Rest your upper back on the bench and extend your hips until your torso is level.',
  'Hollow Hold':
    'Lift your shoulders and legs, reaching your arms overhead. Keep your lower back against the floor as you breathe.',
  'Incline Bench Press':
    'Lower the bar toward your upper chest and press it up over your shoulders.',
  'Incline Curl':
    'Let your arms hang from the incline bench, then curl the weights without moving your elbows forward.',
  'Incline Dumbbell Press':
    'Keep your back against the incline and your wrists over your elbows. Press up from the sides of your upper chest.',
  'Incline Press': 'Keep your shoulders supported on the angled bench as you press the bar upward.',
  'Incline Push-up':
    'Place your hands on a bench. Lower your chest toward the edge and press away, keeping your hips in line.',
  'Incline Walk':
    'Walk uphill with a slight forward lean and short steps. Let your arms swing freely.',
  'Inverted Row':
    'Keep a straight line from shoulders to heels. Pull your chest to the bar, then extend your arms.',
  Jogging: 'Take light, short strides and swing your bent arms close to your sides.',
  'Jump Rope':
    'Turn the rope with your wrists. Hop just high enough for the rope to pass under both feet.',
  'Jump Squat':
    'Sit into a squat, swing your arms forward and jump. Land softly and bend your knees.',
  'Jumping Jacks':
    'Jump your feet apart as your arms sweep overhead. Bring your feet together as your arms return to your sides.',
  'Kettlebell Swing':
    'Drive your hips forward and let the bell float. Stay tall until your arms come back toward your ribs, then hinge as the bell swings between your legs.',
  'Knee Push-up':
    'Rest on your knees, keeping your shoulders, hips and knees in line. Lower your chest between your hands and press up.',
  'Lat Pulldown':
    'Secure your thighs under the pad. Draw your elbows down toward your sides, bringing the bar toward your upper chest.',
  'Lateral Lunge':
    'Step out to one side. Sit back over the stepping leg while keeping the other leg long, then push back to center.',
  'Lateral Raise': 'With elbows slightly bent, lift your arms out to the sides to shoulder height.',
  'Leg Curl':
    'Align your knees with the pivot and secure the thigh pad. Curl the roller behind your lower legs down and back, then return slowly.',
  'Leg Extension':
    'Align your knees with the pivot and set the roller just above your ankles. Straighten your knees, then lower with control.',
  'Leg Press': 'Lower the platform while keeping your back supported. Press through both feet.',
  'Leg Raise':
    'Lie on your back with legs together. Lift your legs toward vertical and lower them while keeping your lower back down.',
  Lunge: 'Step forward, lower your back knee, then push off your front foot to return.',
  'Mountain Climber': 'From a high plank, bring one knee toward your chest at a time.',
  'Overhead Press':
    'Start at your shoulders with elbows slightly forward. Move your head back just enough to clear the bar, then finish tall with the bar overhead.',
  'Pec Deck': 'Keep your back supported and bring the handles together in front of your chest.',
  'Pendlay Row':
    'Start each rep from the floor. Hold your back nearly horizontal as you pull the bar to your torso.',
  'Pike Push-up':
    'Start with hips high. Bend your elbows and lower your head forward between your hands, then push back up.',
  Plank: 'Hold a straight line from shoulders to heels, elbows under shoulders. Keep breathing.',
  'Preacher Curl': 'Rest your upper arms on the pad and curl the bar without lifting your elbows.',
  'Pull-up':
    'With palms facing away and arms extended, draw your elbows down until your chin clears the bar. Lower with control.',
  'Push-up':
    'Start in a high plank. Lower your chest and hips together with your elbows angled back. Push the floor away to return.',
  'Reverse Crunch':
    'With knees bent, draw your thighs toward your chest and curl your hips off the floor. Lower slowly.',
  'Reverse Fly':
    'Hinge forward and spread your arms to the sides with a slight bend in your elbows.',
  'Reverse Lunge': 'Step back and lower your back knee. Push through your front foot to stand.',
  'Romanian Deadlift':
    'Keep a slight bend in your knees. Send your hips back with the bar close to your legs, then drive your hips forward to stand.',
  'Rowing Machine':
    'Push through your feet, swing your torso back slightly, then draw the handle to your lower ribs. Reach forward before bending your knees.',
  Running:
    'Drive your arms opposite your legs. Let the trailing heel lift as the knee swings forward.',
  'Russian Twist':
    'Sit with knees bent, heels down and torso leaning back. Turn your shoulders and hands together from side to side.',
  'Seated Calf Raise':
    'Sit with the load above your knees. Keep the balls of your feet on the step as you lift and lower your heels.',
  'Shoulder Press': 'Sit tall and press the weights from shoulder height to overhead.',
  Shrug: 'With straight arms, lift your shoulders toward your ears and lower slowly.',
  'Side Plank':
    'Support yourself on one forearm with your elbow under your shoulder. Hold your hips up.',
  'Single-Leg Romanian Deadlift':
    'Balance on one leg. Hinge forward as the other leg reaches back, then bring your hips forward to stand.',
  'Sit-up':
    'Curl your shoulders up first, then lift your torso toward your thighs. Lower slowly and unroll onto the floor.',
  'Skater Jump':
    'Bound sideways onto one leg. Sweep the trailing foot behind you and swing the opposite arm across as you land.',
  'Skull Crusher':
    'Keep your upper arms steady. Bend your elbows to lower the bar behind your head, then extend without swinging.',
  'Split Squat': 'Keep a staggered stance. Lower your back knee and rise without stepping.',
  Sprinting:
    'Lean forward slightly, driving each knee and the opposite arm forward as you push off.',
  Squat: 'Bend your hips and knees together. Keep both feet planted as you stand.',
  'Stair Climber':
    'Stand tall and alternate pressing each step down. Rest your hands lightly on the rails.',
  'Step-up':
    'Plant one foot on the step. Push through it to lift yourself, then step down with control.',
  'Straight-Arm Pulldown':
    'Hinge slightly and keep your arms long. Sweep the bar from shoulder height toward your thighs, then return slowly.',
  'Sumo Deadlift':
    'Take a wide stance and grip inside your knees. Keep your knees in line with your toes as you extend your hips and knees together.',
  'Sumo Squat':
    'Take a wide stance with toes turned out. Bend your knees in line with your toes and rise through both feet.',
  Superman:
    'Lie face down with arms extended. Gently lift your arms and legs together, pause, then lower.',
  'T-Bar Row':
    'Hold the hinge. Pull the handle toward your torso, then lower the weight along the same arc.',
  'Trap Bar Deadlift':
    'Stand inside the frame and grip the handles. Push through both feet to stand. Lower the plates to the floor with control.',
  'Treadmill Run':
    'Stay near the center of the belt. Run with a relaxed arm swing and quick, even steps.',
  'Triceps Extension':
    'Cup the upper end of one dumbbell in both hands. Keep your upper arms steady as you lower it behind your head and extend overhead.',
  'Triceps Kickback':
    'Hinge forward and hold your upper arms alongside your torso. Straighten your elbows to move the dumbbells behind you.',
  'Triceps Pushdown': 'Keep your elbows by your sides and straighten your arms against the cable.',
  'Upright Row':
    'Draw the bar up close to your torso with elbows leading out to the sides. Stop below shoulder height and lower slowly.',
  Walking:
    'Swing your arms opposite your steps. Roll from heel to toe with one foot always on the ground.',
  'Walking Lunge':
    'Step into a lunge, drive up through your front foot and step through with the other leg.',
  'Wall Sit':
    'Keep your back against the wall with thighs near parallel to the floor. Hold and breathe.',
};

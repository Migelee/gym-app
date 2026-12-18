/* ============================================================
   Built-in programs. Each day is a startable routine:
   items = [exerciseId, sets, target reps (or seconds for holds)]
   ============================================================ */

const PROGRAMS = [
  {
    id: 'fb', name: 'Full Body', level: 'Beginner', freq: '3× / week',
    desc: 'Alternate A and B. Every big muscle, three times a week — the fastest way to build a base.',
    days: [
      { name: 'Full Body A', items: [['back-squat',3,8],['barbell-bench-press',3,8],['barbell-row',3,8],['dumbbell-lateral-raise',2,12],['plank',3,45]] },
      { name: 'Full Body B', items: [['romanian-deadlift',3,8],['overhead-press',3,8],['lat-pulldown-wide',3,10],['leg-press',2,12],['dumbbell-curl',2,12]] }
    ]
  },
  {
    id: 'ppl', name: 'Push / Pull / Legs', level: 'Intermediate', freq: '3–6× / week',
    desc: 'The classic bodybuilding split. Run it once (3 days) or twice (6 days) a week.',
    days: [
      { name: 'Push', items: [['barbell-bench-press',4,6],['incline-dumbbell-press',3,10],['dumbbell-shoulder-press',3,10],['dumbbell-lateral-raise',3,15],['cable-pushdown-rope',3,12],['overhead-cable-extension',2,12]] },
      { name: 'Pull', items: [['conventional-deadlift',3,5],['pull-up',3,8],['seated-cable-row-close-grip',3,10],['face-pull',3,15],['barbell-curl',3,10],['hammer-curl',2,12]] },
      { name: 'Legs', items: [['back-squat',4,6],['romanian-deadlift',3,10],['leg-press',3,12],['lying-leg-curl',3,12],['standing-calf-raise-machine',4,12],['hanging-leg-raise',3,12]] }
    ]
  },
  {
    id: 'ul', name: 'Upper / Lower', level: 'Intermediate', freq: '4× / week',
    desc: 'Train each half of the body twice a week. Great balance of strength and size.',
    days: [
      { name: 'Upper', items: [['barbell-bench-press',4,6],['barbell-row',4,8],['overhead-press',3,8],['lat-pulldown-wide',3,10],['dumbbell-curl',2,12],['cable-pushdown-rope',2,12]] },
      { name: 'Lower', items: [['back-squat',4,6],['romanian-deadlift',3,8],['bulgarian-split-squat',3,10],['seated-leg-curl',3,12],['standing-calf-raise-machine',3,15],['cable-crunch',3,15]] }
    ]
  },
  {
    id: '5x5', name: '5×5 Strength', level: 'Beginner', freq: '3× / week',
    desc: 'Heavy compound lifts, five sets of five. Add weight every session you complete all reps.',
    days: [
      { name: '5×5 A', items: [['back-squat',5,5],['barbell-bench-press',5,5],['barbell-row',5,5]] },
      { name: '5×5 B', items: [['back-squat',5,5],['overhead-press',5,5],['conventional-deadlift',1,5]] }
    ]
  },
  {
    id: 'home', name: 'Home / No Equipment', level: 'Any', freq: '3–4× / week',
    desc: 'Bodyweight only. Push reps up over time and graduate to harder variations.',
    days: [
      { name: 'Bodyweight Upper', items: [['push-up',4,15],['pike-push-up',3,10],['inverted-row',4,10],['diamond-push-up',3,10],['plank',3,45]] },
      { name: 'Bodyweight Lower', items: [['bodyweight-squat',4,20],['reverse-lunge',3,12],['single-leg-glute-bridge',3,12],['bodyweight-calf-raise',3,20],['dead-bug',3,12]] }
    ]
  }
];

/* Short form cues for the most common lifts. */
const CUES = {
  'barbell-bench-press': ['Shoulder blades pinched and down', 'Feet planted, slight arch', 'Bar touches lower chest', 'Press up and slightly back'],
  'back-squat': ['Bar on upper back, brace hard', 'Knees track over toes', 'Hips below knees if mobility allows', 'Drive up through mid-foot'],
  'conventional-deadlift': ['Bar over mid-foot', 'Lats tight, chest up', 'Push the floor away', 'Lock out with glutes, not lower back'],
  'overhead-press': ['Squeeze glutes and brace', 'Bar starts on front delts', 'Move your head back, then through', 'Finish with bar over mid-foot'],
  'barbell-row': ['Hinge to ~45°', 'Pull bar to lower ribs', 'Elbows back, not out', 'Control the descent'],
  'pull-up': ['Full hang at the bottom', 'Lead with the chest', 'Chin over the bar', 'No kipping for strict reps'],
  'chin-up': ['Palms facing you', 'Full hang at the bottom', 'Pull elbows to ribs', 'Chin clearly over bar'],
  'romanian-deadlift': ['Soft knees, hips back', 'Bar slides down the thighs', 'Stop at hamstring stretch', 'Neutral spine throughout'],
  'front-squat': ['Elbows high', 'Upright torso', 'Sit straight down', 'Brace before every rep'],
  'leg-press': ['Lower back stays on pad', 'Feet shoulder-width', 'Knees don’t cave in', 'Don’t lock knees at top'],
  'lat-pulldown-wide': ['Slight lean back', 'Pull to upper chest', 'Drive elbows down', 'Slow return'],
  'dumbbell-bench-press': ['Elbows ~45° from body', 'Deep stretch at bottom', 'Press dumbbells together lightly', 'Wrists stacked over elbows'],
  'incline-dumbbell-press': ['Bench at 30°', 'Shoulder blades back', 'Lower to upper chest', 'Press in a slight arc'],
  'dumbbell-shoulder-press': ['Neutral spine, core braced', 'Start at ear height', 'Press straight up', 'Don’t clash weights'],
  'dumbbell-lateral-raise': ['Slight elbow bend', 'Lead with elbows', 'Raise to shoulder height', 'Slow 2-second lowering'],
  'barbell-curl': ['Elbows pinned at sides', 'No hip swing', 'Squeeze at the top', 'Full extension at bottom'],
  'dumbbell-curl': ['Elbows at sides', 'Supinate as you curl', 'Squeeze the biceps', 'Control the negative'],
  'hammer-curl': ['Neutral grip', 'Elbows stay still', 'Curl to shoulder height', 'Slow lowering'],
  'cable-pushdown-rope': ['Elbows tucked', 'Spread the rope at bottom', 'Only forearms move', 'Full lockout'],
  'skull-crusher-ez-bar': ['Upper arms angled slightly back', 'Lower bar behind the head', 'Only elbows bend', 'Extend fully'],
  'overhead-cable-extension': ['Face away from stack', 'Elbows point forward', 'Deep stretch behind head', 'Extend to lockout'],
  'barbell-hip-thrust': ['Upper back on bench edge', 'Chin tucked', 'Drive through heels', 'Full hip lockout, squeeze glutes'],
  'bulgarian-split-squat': ['Rear foot on bench', 'Front shin fairly vertical', 'Drop straight down', 'Push through front heel'],
  'lying-leg-curl': ['Hips pressed into pad', 'Curl heels to glutes', 'Pause at the top', 'Slow lowering'],
  'seated-leg-curl': ['Thigh pad tight', 'Curl fully', 'Pause and squeeze', 'Control back up'],
  'leg-extension': ['Knee aligned with pivot', 'Extend fully', 'Squeeze quads 1 second', 'Slow lowering'],
  'standing-calf-raise-machine': ['Full stretch at the bottom', 'Rise onto big toe', 'Pause at the top', 'No bouncing'],
  'seated-cable-row-close-grip': ['Chest up, tall torso', 'Pull handle to belly', 'Squeeze shoulder blades', 'Let shoulders reach forward on return'],
  'face-pull': ['Rope at eye level', 'Pull toward forehead', 'Elbows high and wide', 'Rotate hands back at the end'],
  'push-up': ['Body in a straight line', 'Hands under shoulders', 'Chest to an inch from floor', 'Elbows ~45°'],
  'chest-dip': ['Lean torso forward', 'Elbows flare slightly', 'Lower until shoulders below elbows', 'Press to lockout'],
  'triceps-dip': ['Torso upright', 'Elbows track back', 'Lower to 90° elbows', 'Lock out at top'],
  'plank': ['Elbows under shoulders', 'Squeeze glutes', 'Ribs down, no sagging hips', 'Breathe steadily'],
  'hanging-leg-raise': ['Dead hang, no swinging', 'Curl the pelvis up', 'Legs to hip height or higher', 'Lower slowly'],
  'cable-crunch': ['Kneel facing stack', 'Hips stay still', 'Curl ribs toward pelvis', 'Squeeze abs at bottom'],
  'kettlebell-swing': ['Hinge, don’t squat', 'Hike the bell back', 'Snap hips forward', 'Bell floats to chest height'],
  'power-clean': ['Start like a deadlift', 'Explode at the hips', 'Pull yourself under', 'Catch in front rack'],
  'inverted-row': ['Body straight as a plank', 'Pull chest to bar', 'Squeeze shoulder blades', 'Lower with control'],
  'goblet-squat': ['Hold weight at chest', 'Elbows inside knees', 'Sit deep, chest up', 'Drive through heels']
};

// The drawings are schematics, not instructions for adjusting a particular machine.
const schematic = (label, drawing) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" role="img" aria-label="${label} machine schematic">
<rect x="1" y="1" width="238" height="158" fill="#fff" stroke="#334155"/>
<g fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
<text x="12" y="146" font-family="sans-serif" font-size="11" fill="#334155">${label} - SCHEMATIC</text></svg>`;

export const exercises = [
  {
    id: 'leg-press', name: 'Leg press', machine: 'Leg press', muscles: ['quadriceps', 'glutes', 'hamstrings'],
    setup: ['Ask a trainer to explain the safety stops and adjust the seat.', 'Place feet about hip-width on the platform and select a manageable load.'],
    position: 'Sit with your back and pelvis supported; align knees with toes.',
    steps: ['Release the stops only when you can control the platform.', 'Lower slowly only as far as your back stays against the pad.', 'Press through the whole foot to return without locking your knees; engage the stops before exiting.'],
    breathing: 'Inhale on the way down; exhale as you press.',
    posture: 'Keep heels planted and knees tracking over toes.',
    mistakes: ['Letting the lower back round', 'Allowing knees to collapse inward', 'Locking the knees'],
    beginner: 'Use a comfortable range and ask for help with the safety stops.',
    illustration: schematic('LEG PRESS', '<path d="M22 124h196M38 124l28-42h46l28 42M56 45l18 37M75 41h30M150 31l-20 45M158 35l-20 45M111 82l23-18M105 82l25-5"/><circle cx="77" cy="58" r="9"/><path d="M83 67l20 15"/>')
  },
  {
    id: 'leg-curl', name: 'Seated leg curl', machine: 'Leg curl', muscles: ['hamstrings'],
    setup: ['Align the machine pivot with your knee.', 'Adjust the back and ankle pads so the roller rests above your heels.'],
    position: 'Sit tall with thighs secured and knees aligned with the pivot.',
    steps: ['Hold the handles and curl your lower legs down and back.', 'Pause briefly, then return slowly without letting the stack slam.'],
    breathing: 'Exhale while curling; inhale on the return.',
    posture: 'Keep hips against the seat and move at the knees.',
    mistakes: ['Lifting hips', 'Swinging the weight', 'Placing the roller on the Achilles tendon'],
    beginner: 'Start lightly and use a comfortable pain-free range.',
    illustration: schematic('LEG CURL', '<path d="M25 124h190M55 124V68h48M55 68V35M103 68l24 2 24 30M151 100h22M170 100l-10 24M185 40v84M180 48h20v48h-20z"/><circle cx="76" cy="42" r="9"/><path d="M77 51l4 17"/>')
  },
  {
    id: 'leg-extension', name: 'Leg extension', machine: 'Leg extension', muscles: ['quadriceps'],
    setup: ['Align the pivot with your knee and set the backrest.', 'Place the roller on the lower shin above the ankle.'],
    position: 'Sit with your back supported and knees aligned with the machine pivot.',
    steps: ['Straighten your knees smoothly within a comfortable range without snapping them locked.', 'Lower slowly to the starting position.'],
    breathing: 'Exhale as you extend; inhale as you lower.',
    posture: 'Keep your hips down and avoid leaning back for momentum.',
    mistakes: ['Kicking the weight', 'Locking knees forcefully', 'Using a painful range'],
    beginner: 'Use a light trial load; stop if your knees hurt.',
    illustration: schematic('LEG EXTENSION', '<path d="M25 124h190M50 124V68h54M50 68V35M104 68l25 4 27-9M156 63h22M131 73l11 51M190 42v82M182 48h20v46h-20z"/><circle cx="75" cy="42" r="9"/><path d="M75 51l6 17"/>')
  },
  {
    id: 'adductor', name: 'Hip adductor', machine: 'Adductor', muscles: ['inner thighs'],
    setup: ['Set the pads against the inner thighs.', 'Choose a comfortable starting width without forcing a stretch.'],
    position: 'Sit tall with your back supported and feet on the supports.',
    steps: ['Bring your knees toward each other smoothly.', 'Return slowly to the comfortable starting width.'],
    breathing: 'Exhale as you bring the legs together; inhale on the return.',
    posture: 'Keep the pelvis still and back against the pad.',
    mistakes: ['Bouncing at the widest position', 'Using momentum', 'Forcing a deep stretch'],
    beginner: 'Use a small comfortable range and controlled movement.',
    illustration: schematic('ADDUCTOR', '<path d="M24 124h192M62 124V66h52M62 66V34M87 68l-25 34M104 68l25 34M51 100h20M120 100h20M164 39v85M158 46h20v46h-20zM48 82l14 12M143 82l-14 12"/><circle cx="87" cy="43" r="9"/><path d="M87 52v14"/>')
  },
  {
    id: 'abductor', name: 'Hip abductor', machine: 'Abductor', muscles: ['outer hips', 'glutes'],
    setup: ['Set the pads against the outer thighs.', 'Adjust the starting width so the hips are comfortable.'],
    position: 'Sit with your back supported and feet on the supports.',
    steps: ['Move your knees outward without twisting your trunk.', 'Return slowly until the legs reach the starting position.'],
    breathing: 'Exhale while moving outward; inhale on the return.',
    posture: 'Keep your pelvis stable and avoid arching your back.',
    mistakes: ['Swinging the torso', 'Bouncing the pads', 'Forcing the hips outward'],
    beginner: 'Use a comfortable range rather than the widest setting.',
    illustration: schematic('ABDUCTOR', '<path d="M24 124h192M62 124V66h52M62 66V34M87 68l-25 34M104 68l25 34M48 100h20M125 100h20M164 39v85M158 46h20v46h-20zM65 82L50 94M126 82l15 12"/><circle cx="87" cy="43" r="9"/><path d="M87 52v14"/>')
  },
  {
    id: 'chest-press', name: 'Chest press', machine: 'Chest press', muscles: ['chest', 'triceps', 'front shoulders'],
    setup: ['Adjust the seat so handles are approximately at mid-chest.', 'Set a manageable load and ask for help adjusting the range.'],
    position: 'Sit with your back supported, feet flat and wrists straight.',
    steps: ['Press handles forward without shrugging or locking your elbows.', 'Return slowly until you feel a comfortable chest stretch.'],
    breathing: 'Exhale while pressing; inhale on the return.',
    posture: 'Keep shoulders down and elbows slightly below shoulder height.',
    mistakes: ['Flaring elbows excessively', 'Arching the back', 'Letting the handles pull the shoulders too far back'],
    beginner: 'Control the return and stop if your shoulders hurt.',
    illustration: schematic('CHEST PRESS', '<path d="M20 124h200M55 124V70h45M55 70V32M161 124V30h35M160 38l-28 25M132 63h-14M90 66l25-3M115 63h13M102 70l25 36M127 106h22"/><circle cx="82" cy="43" r="9"/><path d="M82 52l8 18"/>')
  },
  {
    id: 'vertical-traction', name: 'Vertical traction', machine: 'Vertical traction', muscles: ['lats', 'upper back', 'biceps'],
    setup: ['Adjust the seat and thigh restraint so you are secure.', 'Select a comfortable grip and load.'],
    position: 'Sit tall beneath the handles with feet supported.',
    steps: ['Pull the handles down toward your upper chest, leading with your elbows.', 'Return overhead slowly without letting the stack slam.'],
    breathing: 'Exhale as you pull; inhale as you return.',
    posture: 'Keep your ribs down and avoid leaning far back.',
    mistakes: ['Pulling behind the neck', 'Shrugging', 'Swinging to move the weight'],
    beginner: 'Use a comfortable overhead range and ask for help with the handles.',
    illustration: schematic('VERTICAL TRACTION', '<path d="M22 124h196M52 124V72h56M52 72V42M176 124V20H89M89 20l-16 22M120 20l16 22M73 42h17M136 42h-17M84 67L77 44M96 67l29-23M102 72l24 33M126 105h22"/><circle cx="91" cy="46" r="9"/>')
  },
  {
    id: 'lat-pulldown', name: 'Lat pulldown', machine: 'Lat pulldown', muscles: ['lats', 'upper back', 'biceps'],
    setup: ['Adjust the thigh pad to hold you in place.', 'Select a comfortable load and grip slightly wider than shoulders.'],
    position: 'Sit facing the machine with a tall torso and feet flat.',
    steps: ['Pull the bar toward the upper chest with elbows moving down.', 'Return the bar overhead slowly without losing control.'],
    breathing: 'Exhale on the pull; inhale on the return.',
    posture: 'Keep the neck neutral and lean back only slightly if needed.',
    mistakes: ['Pulling behind the neck', 'Jerking the bar', 'Leaning far back'],
    beginner: 'Ask a trainer to help reach the bar and set the thigh pad.',
    illustration: schematic('LAT PULLDOWN', '<path d="M20 124h200M52 124V75h55M52 75V45M172 124V18H100M100 18v15M61 35h78M65 37l20 27M135 37l-30 27M96 72l25 29M121 101h24M104 80h34"/><circle cx="95" cy="49" r="9"/><path d="M95 58v17"/>')
  },
  {
    id: 'seated-row', name: 'Seated row', machine: 'Seated row', muscles: ['upper back', 'lats', 'biceps'],
    setup: ['Adjust the chest pad or seat if fitted, and place feet on the supports.', 'Choose a grip and manageable load.'],
    position: 'Sit tall with knees soft and arms reaching forward.',
    steps: ['Pull the handles toward your lower ribs with elbows moving back.', 'Extend your arms slowly without rounding your back.'],
    breathing: 'Exhale on the pull; inhale as the arms extend.',
    posture: 'Keep your trunk steady and shoulders away from your ears.',
    mistakes: ['Rocking backward', 'Rounding the lower back', 'Shrugging'],
    beginner: 'Start light and keep the movement smooth.',
    illustration: schematic('SEATED ROW', '<path d="M20 124h200M40 124V84h58M82 84l35 16 30-10M147 90l10 34M91 59l31 12M122 71h20M142 71h45M186 39v85M179 46h18v45h-18zM95 83l-4-24"/><circle cx="90" cy="48" r="9"/>')
  },
  {
    id: 'shoulder-press', name: 'Shoulder press', machine: 'Shoulder press', muscles: ['shoulders', 'triceps'],
    setup: ['Adjust the seat so the handles start near shoulder height.', 'Choose a light load and a comfortable grip.'],
    position: 'Sit with your back supported, feet flat and wrists straight.',
    steps: ['Press the handles upward without shrugging or forcefully locking elbows.', 'Lower slowly to a comfortable shoulder-height position.'],
    breathing: 'Exhale as you press; inhale as you lower.',
    posture: 'Keep your ribs down and lower back against the support.',
    mistakes: ['Overarching the back', 'Pressing through pain', 'Dropping the handles'],
    beginner: 'Ask a trainer to check seat height and shoulder comfort.',
    illustration: schematic('SHOULDER PRESS', '<path d="M20 124h200M55 124V76h53M55 76V39M91 71L72 39M99 71l18-32M66 38h16M110 38h16M72 38L58 21M117 38l14-17M169 124V24h26M103 76l23 31M126 107h20"/><circle cx="95" cy="49" r="9"/>')
  },
  {
    id: 'abdominal-crunch', name: 'Abdominal crunch', machine: 'Abdominal crunch', muscles: ['abdominals'],
    setup: ['Adjust the seat and pads to fit your torso.', 'Select a controllable load and place feet on the supports.'],
    position: 'Sit with hips stable and hold the handles without pulling with your arms.',
    steps: ['Curl your rib cage gently toward your pelvis.', 'Return slowly to neutral without arching backward.'],
    breathing: 'Exhale as you curl; inhale as you return.',
    posture: 'Keep the neck relaxed and movement controlled.',
    mistakes: ['Yanking the handles', 'Jerking the torso', 'Overarching on the return'],
    beginner: 'Twelve repetitions at the recorded load were challenging; reduce it if form suffers.',
    illustration: schematic('AB CRUNCH', '<path d="M22 124h196M52 124V78h56M52 78V38M84 77l21-24M105 53l24 10M127 63h18M110 78l21 28M131 106h19M164 124V28h23M164 28l-37 25"/><circle cx="109" cy="42" r="9"/>')
  },
  {
    id: 'treadmill', name: 'Treadmill walk', machine: 'Treadmill', muscles: ['legs', 'cardiovascular system'],
    setup: ['Attach the safety clip and learn the stop button.', 'Start the belt slowly before increasing speed.'],
    position: 'Stand upright, looking ahead, with room between you and the console.',
    steps: ['Walk at an easy conversational pace.', 'Slow the belt to a stop before stepping off.'],
    breathing: 'Breathe naturally and steadily.',
    posture: 'Keep shoulders relaxed and avoid leaning on the rails.',
    mistakes: ['Starting too fast', 'Stepping off a moving belt', 'Holding your breath'],
    beginner: 'Use a flat or comfortable incline and the handrails for balance when needed.',
    illustration: schematic('TREADMILL', '<path d="M25 119h170l18 10H25zM155 118l18-75h28M172 43l-9-12h38M97 60l-10 28-14 28M87 88l24 26M98 61l18 12 20-8"/><circle cx="102" cy="48" r="9"/>')
  },
  {
    id: 'cycling', name: 'Stationary cycling', machine: 'Stationary bike', muscles: ['quadriceps', 'glutes', 'cardiovascular system'],
    setup: ['Adjust the saddle so your knee remains slightly bent at the bottom of the pedal stroke.', 'Set low resistance and secure your feet.'],
    position: 'Sit comfortably with a long back and relaxed shoulders.',
    steps: ['Pedal smoothly at an easy conversational pace.', 'Reduce resistance and slow down before stopping.'],
    breathing: 'Breathe naturally and steadily.',
    posture: 'Keep knees tracking in line with feet and avoid rocking.',
    mistakes: ['Setting the saddle too low', 'Starting at excessive resistance', 'Locking the knees'],
    beginner: 'Ask a trainer to help adjust the bike.',
    illustration: schematic('CYCLING', '<path d="M35 124h164M83 124l22-48 24 48M91 76h28M105 76l-7-25M88 51h20M129 124l27-60h18M158 64l-7-15h25M105 92l22 10-10 15M105 92l-17 18"/><circle cx="105" cy="92" r="15"/>')
  }
];

export const initialMachines = [
  { id: 'leg-press', name: 'Leg press', weight: 50, alternatives: [], unit: 'kg', notes: 'Recorded starting load; confirm the machine and comfortable form.' },
  { id: 'leg-curl', name: 'Seated leg curl', weight: 32.5, alternatives: [], unit: 'kg', notes: 'Recorded starting load; confirm comfortable form.' },
  { id: 'leg-extension', name: 'Leg extension', weight: null, alternatives: [], unit: 'kg', notes: 'Unknown load: try a light setting with a trainer.' },
  { id: 'adductor', name: 'Hip adductor', weight: 25, alternatives: ['abductor'], unit: 'kg', notes: 'Recorded starting load; may alternate with abductor.' },
  { id: 'abductor', name: 'Hip abductor', weight: 35, alternatives: ['adductor'], unit: 'kg', notes: 'Recorded starting load; may alternate with adductor.' },
  { id: 'chest-press', name: 'Chest press', weight: 20, alternatives: [], unit: 'kg', notes: 'Recorded starting load; review progression manually.' },
  { id: 'vertical-traction', name: 'Vertical traction', weight: 27.5, alternatives: ['lat-pulldown'], unit: 'kg', notes: 'Recorded starting load; use instead of lat pulldown on the same day.' },
  { id: 'lat-pulldown', name: 'Lat pulldown', weight: 30, alternatives: ['vertical-traction'], unit: 'kg', notes: 'Recorded starting load; alternative recorded: 35 kg x 8 reps. Use instead of vertical traction on the same day.' },
  { id: 'seated-row', name: 'Seated row', weight: null, alternatives: [], unit: 'kg', notes: 'Unknown load: try a light setting with a trainer.' },
  { id: 'shoulder-press', name: 'Shoulder press', weight: null, alternatives: [], unit: 'kg', notes: 'Unknown load: try a light setting with a trainer.' },
  { id: 'abdominal-crunch', name: 'Abdominal crunch', weight: 20, alternatives: [], unit: 'kg', notes: 'Recorded starting load: 12 reps were challenging; reduce load if form suffers.' }
];

export const initialPlans = [
  {
    id: 'day-1', name: 'Lower body and core', weekday: 1, time: '18:30', minutes: 60,
    items: [
      { exerciseId: 'treadmill', sets: 1, repsMin: 0, repsMax: 0, rest: 0, minutes: 7 },
      { exerciseId: 'leg-press', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'leg-curl', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'adductor', sets: 2, repsMin: 8, repsMax: 12, rest: 60, minutes: 0 },
      { exerciseId: 'abdominal-crunch', sets: 2, repsMin: 8, repsMax: 12, rest: 60, minutes: 0 }
    ],
    cooldown: 'Walk easily for 5 minutes, then use the remaining time for gentle mobility and transitions. Abductor may replace adductor.'
  },
  {
    id: 'day-2', name: 'Upper body', weekday: 3, time: '18:30', minutes: 60,
    items: [
      { exerciseId: 'treadmill', sets: 1, repsMin: 0, repsMax: 0, rest: 0, minutes: 7 },
      { exerciseId: 'chest-press', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'vertical-traction', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'seated-row', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'shoulder-press', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 }
    ],
    cooldown: 'Walk easily for 5 minutes, then use the remaining time for gentle mobility and transitions. Lat pulldown may replace vertical traction.'
  },
  {
    id: 'day-3', name: 'Full body and core', weekday: 5, time: '18:30', minutes: 60,
    items: [
      { exerciseId: 'treadmill', sets: 1, repsMin: 0, repsMax: 0, rest: 0, minutes: 7 },
      { exerciseId: 'leg-press', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'chest-press', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'lat-pulldown', sets: 2, repsMin: 8, repsMax: 12, rest: 90, minutes: 0 },
      { exerciseId: 'abductor', sets: 2, repsMin: 8, repsMax: 12, rest: 60, minutes: 0 },
      { exerciseId: 'abdominal-crunch', sets: 2, repsMin: 8, repsMax: 12, rest: 60, minutes: 0 }
    ],
    cooldown: 'Walk easily for 5 minutes; allow the remaining time for transitions. Adductor may replace abductor; vertical traction may replace lat pulldown.'
  }
];

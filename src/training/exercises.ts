// Exercise library. Each movement "pattern" has a pool of variations, ordered
// roughly from most joint-friendly to most demanding. The program rotates
// through these so sessions stay varied while still repeating often enough to
// measure progress.

export type Pattern =
  | "squat"
  | "hinge"
  | "hPush"
  | "hPull"
  | "vPush"
  | "vPull"
  | "singleLeg"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "core"
  | "carry";

export type Equipment = "barbell" | "dumbbell" | "machine" | "cable" | "bodyweight";
export type Role = "main" | "accessory";
/** How the "reps" number is measured. */
export type Measure = "reps" | "seconds";

export interface Exercise {
  id: string;
  name: string;
  pattern: Pattern;
  equipment: Equipment;
  /** Smallest sensible jump in kg (per dumbbell for dumbbell work). */
  increment: number;
  /**
   * Very conservative first-time load as a fraction of body weight
   * (per hand for dumbbells). 0 means bodyweight / pick by feel.
   */
  startFraction: number;
  measure: Measure;
  cue: string;
  /** True if the logged weight is per hand (dumbbells, farmer carries). */
  perHand?: boolean;
}

const E = (e: Exercise) => e;

export const EXERCISES: Exercise[] = [
  // Squat pattern
  E({ id: "goblet-squat", name: "Goblet squat", pattern: "squat", equipment: "dumbbell", increment: 2, startFraction: 0.18, measure: "reps", cue: "Hold the bell at your chest, sit between your heels, chest tall." }),
  E({ id: "leg-press", name: "Leg press", pattern: "squat", equipment: "machine", increment: 5, startFraction: 0.9, measure: "reps", cue: "Feet shoulder-width, lower until hips start to tuck, then drive." }),
  E({ id: "hack-squat", name: "Hack squat (machine)", pattern: "squat", equipment: "machine", increment: 5, startFraction: 0.35, measure: "reps", cue: "Back flat on the pad, controlled 2-second lowering." }),
  E({ id: "back-squat", name: "Barbell back squat", pattern: "squat", equipment: "barbell", increment: 2.5, startFraction: 0.5, measure: "reps", cue: "Brace before each rep, knees track over toes." }),
  E({ id: "front-squat", name: "Front squat", pattern: "squat", equipment: "barbell", increment: 2.5, startFraction: 0.4, measure: "reps", cue: "Elbows high, upright torso, sit straight down." }),

  // Hinge pattern
  E({ id: "db-rdl", name: "Dumbbell Romanian deadlift", pattern: "hinge", equipment: "dumbbell", increment: 2, startFraction: 0.18, measure: "reps", cue: "Soft knees, push hips back, bells slide down your thighs.", perHand: true }),
  E({ id: "hip-thrust", name: "Barbell hip thrust", pattern: "hinge", equipment: "barbell", increment: 2.5, startFraction: 0.5, measure: "reps", cue: "Chin tucked, ribs down, squeeze glutes at the top for a beat." }),
  E({ id: "trap-bar-dl", name: "Trap bar deadlift", pattern: "hinge", equipment: "barbell", increment: 5, startFraction: 0.6, measure: "reps", cue: "Push the floor away, stand tall, don't lean back." }),
  E({ id: "bb-rdl", name: "Barbell Romanian deadlift", pattern: "hinge", equipment: "barbell", increment: 2.5, startFraction: 0.45, measure: "reps", cue: "Bar stays against legs, stop when hamstrings are stretched." }),
  E({ id: "back-extension", name: "45° back extension", pattern: "hinge", equipment: "bodyweight", increment: 2.5, startFraction: 0, measure: "reps", cue: "Hinge at the hips, finish with glutes, no over-arching." }),

  // Horizontal push
  E({ id: "db-bench", name: "Dumbbell bench press", pattern: "hPush", equipment: "dumbbell", increment: 2, startFraction: 0.14, measure: "reps", cue: "Shoulder blades pinned back, elbows ~45° from your body.", perHand: true }),
  E({ id: "machine-chest", name: "Machine chest press", pattern: "hPush", equipment: "machine", increment: 5, startFraction: 0.35, measure: "reps", cue: "Handles at mid-chest, press without shrugging." }),
  E({ id: "incline-db", name: "Incline dumbbell press", pattern: "hPush", equipment: "dumbbell", increment: 2, startFraction: 0.12, measure: "reps", cue: "Bench at ~30°, lower to upper chest.", perHand: true }),
  E({ id: "bb-bench", name: "Barbell bench press", pattern: "hPush", equipment: "barbell", increment: 2.5, startFraction: 0.45, measure: "reps", cue: "Feet planted, slight arch, touch lower chest." }),
  E({ id: "db-floor-press", name: "Dumbbell floor press", pattern: "hPush", equipment: "dumbbell", increment: 2, startFraction: 0.14, measure: "reps", cue: "Shoulder-friendly: pause elbows on the floor each rep.", perHand: true }),

  // Horizontal pull
  E({ id: "chest-supported-row", name: "Chest-supported dumbbell row", pattern: "hPull", equipment: "dumbbell", increment: 2, startFraction: 0.14, measure: "reps", cue: "Chest on incline bench, pull elbows to hips.", perHand: true }),
  E({ id: "seated-cable-row", name: "Seated cable row", pattern: "hPull", equipment: "cable", increment: 2.5, startFraction: 0.4, measure: "reps", cue: "Your old rowing finish: tall chest, no lean-back swing." }),
  E({ id: "one-arm-db-row", name: "One-arm dumbbell row", pattern: "hPull", equipment: "dumbbell", increment: 2, startFraction: 0.2, measure: "reps", cue: "Hand on bench, flat back, row to the hip.", perHand: true }),
  E({ id: "t-bar-row", name: "Chest-supported T-bar row", pattern: "hPull", equipment: "machine", increment: 5, startFraction: 0.35, measure: "reps", cue: "Pause at the top, control the way down." }),
  E({ id: "bb-row", name: "Barbell bent-over row", pattern: "hPull", equipment: "barbell", increment: 2.5, startFraction: 0.45, measure: "reps", cue: "Brace hard, torso ~45°, bar to lower ribs." }),

  // Vertical push
  E({ id: "seated-db-press", name: "Seated dumbbell shoulder press", pattern: "vPush", equipment: "dumbbell", increment: 2, startFraction: 0.1, measure: "reps", cue: "Back supported, press up and slightly in.", perHand: true }),
  E({ id: "landmine-press", name: "Half-kneeling landmine press", pattern: "vPush", equipment: "barbell", increment: 2.5, startFraction: 0.15, measure: "reps", cue: "Shoulder-friendly angle, ribs down, press up and forward." }),
  E({ id: "machine-shoulder", name: "Machine shoulder press", pattern: "vPush", equipment: "machine", increment: 5, startFraction: 0.25, measure: "reps", cue: "Handles at chin height, press without arching." }),
  E({ id: "ohp", name: "Standing barbell press", pattern: "vPush", equipment: "barbell", increment: 2.5, startFraction: 0.3, measure: "reps", cue: "Squeeze glutes, head through at the top." }),

  // Vertical pull
  E({ id: "lat-pulldown", name: "Lat pulldown", pattern: "vPull", equipment: "cable", increment: 2.5, startFraction: 0.45, measure: "reps", cue: "Pull elbows down to your ribs, slight lean back." }),
  E({ id: "assisted-pullup", name: "Assisted pull-up (machine)", pattern: "vPull", equipment: "machine", increment: 5, startFraction: 0, measure: "reps", cue: "Log the assistance weight. Less assistance = progress." }),
  E({ id: "neutral-pulldown", name: "Neutral-grip pulldown", pattern: "vPull", equipment: "cable", increment: 2.5, startFraction: 0.45, measure: "reps", cue: "Palms facing, full stretch at the top." }),
  E({ id: "single-arm-pulldown", name: "Single-arm cable pulldown", pattern: "vPull", equipment: "cable", increment: 2.5, startFraction: 0.15, measure: "reps", cue: "Kneel, drive elbow to hip, feel the lat." }),
  E({ id: "pullup", name: "Pull-up", pattern: "vPull", equipment: "bodyweight", increment: 2.5, startFraction: 0, measure: "reps", cue: "Dead hang to chin over bar. Log added weight (0 = bodyweight)." }),

  // Single leg
  E({ id: "split-squat", name: "Dumbbell split squat", pattern: "singleLeg", equipment: "dumbbell", increment: 2, startFraction: 0.1, measure: "reps", cue: "Reps per leg. Back knee drops straight down.", perHand: true }),
  E({ id: "step-up", name: "Dumbbell step-up", pattern: "singleLeg", equipment: "dumbbell", increment: 2, startFraction: 0.1, measure: "reps", cue: "Reps per leg. Knee-height box, drive through the front heel.", perHand: true }),
  E({ id: "reverse-lunge", name: "Reverse lunge", pattern: "singleLeg", equipment: "dumbbell", increment: 2, startFraction: 0.1, measure: "reps", cue: "Reps per leg. Step back, torso tall.", perHand: true }),
  E({ id: "bulgarian", name: "Bulgarian split squat", pattern: "singleLeg", equipment: "dumbbell", increment: 2, startFraction: 0.08, measure: "reps", cue: "Reps per leg. Rear foot on bench, slow down, strong up.", perHand: true }),

  // Shoulder health (great for ex-rowers)
  E({ id: "face-pull", name: "Cable face pull", pattern: "shoulders", equipment: "cable", increment: 2.5, startFraction: 0.12, measure: "reps", cue: "Rope to forehead, thumbs back, squeeze rear delts." }),
  E({ id: "reverse-fly", name: "Reverse dumbbell fly", pattern: "shoulders", equipment: "dumbbell", increment: 1, startFraction: 0.05, measure: "reps", cue: "Chest on incline bench, light weight, slow.", perHand: true }),
  E({ id: "lateral-raise", name: "Dumbbell lateral raise", pattern: "shoulders", equipment: "dumbbell", increment: 1, startFraction: 0.06, measure: "reps", cue: "Lead with elbows, stop at shoulder height.", perHand: true }),
  E({ id: "cable-ext-rot", name: "Cable external rotation", pattern: "shoulders", equipment: "cable", increment: 1.25, startFraction: 0.04, measure: "reps", cue: "Reps per arm. Elbow pinned to your side, rotate out." }),

  // Arms
  E({ id: "db-curl", name: "Dumbbell curl", pattern: "biceps", equipment: "dumbbell", increment: 1, startFraction: 0.1, measure: "reps", cue: "No swinging, full stretch at the bottom.", perHand: true }),
  E({ id: "hammer-curl", name: "Hammer curl", pattern: "biceps", equipment: "dumbbell", increment: 1, startFraction: 0.11, measure: "reps", cue: "Thumbs up, elbows still.", perHand: true }),
  E({ id: "cable-curl", name: "Cable curl", pattern: "biceps", equipment: "cable", increment: 2.5, startFraction: 0.15, measure: "reps", cue: "Constant tension, squeeze at the top." }),
  E({ id: "incline-curl", name: "Incline dumbbell curl", pattern: "biceps", equipment: "dumbbell", increment: 1, startFraction: 0.08, measure: "reps", cue: "Arms hang behind you for a big stretch.", perHand: true }),
  E({ id: "pushdown", name: "Cable triceps pushdown", pattern: "triceps", equipment: "cable", increment: 2.5, startFraction: 0.2, measure: "reps", cue: "Elbows glued to your sides, lock out fully." }),
  E({ id: "overhead-ext", name: "Overhead cable triceps extension", pattern: "triceps", equipment: "cable", increment: 2.5, startFraction: 0.15, measure: "reps", cue: "Face away from the stack, stretch behind your head." }),
  E({ id: "db-skull", name: "Dumbbell skull crusher", pattern: "triceps", equipment: "dumbbell", increment: 1, startFraction: 0.08, measure: "reps", cue: "Lower bells beside your head, elbows pointed up.", perHand: true }),
  E({ id: "dips-assisted", name: "Assisted dip (machine)", pattern: "triceps", equipment: "machine", increment: 5, startFraction: 0, measure: "reps", cue: "Log the assistance weight. Stay upright, shallow if shoulders complain." }),

  // Core
  E({ id: "dead-bug", name: "Dead bug", pattern: "core", equipment: "bodyweight", increment: 0, startFraction: 0, measure: "reps", cue: "Reps per side. Low back pressed into the floor." }),
  E({ id: "pallof", name: "Pallof press", pattern: "core", equipment: "cable", increment: 1.25, startFraction: 0.08, measure: "reps", cue: "Reps per side. Resist the twist, press straight out." }),
  E({ id: "plank", name: "Front plank", pattern: "core", equipment: "bodyweight", increment: 0, startFraction: 0, measure: "seconds", cue: "Squeeze glutes, ribs down, breathe." }),
  E({ id: "side-plank", name: "Side plank", pattern: "core", equipment: "bodyweight", increment: 0, startFraction: 0, measure: "seconds", cue: "Seconds per side. Hips high, straight line." }),
  E({ id: "woodchop", name: "Cable woodchop", pattern: "core", equipment: "cable", increment: 1.25, startFraction: 0.1, measure: "reps", cue: "Reps per side. Rotate through hips, arms long." }),
  E({ id: "hanging-knee", name: "Hanging knee raise", pattern: "core", equipment: "bodyweight", increment: 0, startFraction: 0, measure: "reps", cue: "Curl the pelvis up, no swinging." }),

  // Carries
  E({ id: "farmer-carry", name: "Farmer's carry", pattern: "carry", equipment: "dumbbell", increment: 2, startFraction: 0.25, measure: "seconds", cue: "Walk tall for the time. Heavy but never sloppy.", perHand: true }),
  E({ id: "suitcase-carry", name: "Suitcase carry", pattern: "carry", equipment: "dumbbell", increment: 2, startFraction: 0.2, measure: "seconds", cue: "One side at a time, don't lean.", perHand: true }),
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e]),
);

export function exercisesForPattern(p: Pattern): Exercise[] {
  return EXERCISES.filter((e) => e.pattern === p);
}

/**
 * Pattern pools in rotation order. Block 0 (re-entry) uses index 0, so the
 * first options are the most forgiving.
 */
export const POOLS: Record<Pattern, string[]> = {
  squat: ["goblet-squat", "leg-press", "hack-squat", "back-squat", "front-squat"],
  hinge: ["db-rdl", "hip-thrust", "trap-bar-dl", "bb-rdl"],
  hPush: ["db-bench", "machine-chest", "incline-db", "bb-bench", "db-floor-press"],
  hPull: ["chest-supported-row", "seated-cable-row", "one-arm-db-row", "t-bar-row", "bb-row"],
  vPush: ["seated-db-press", "landmine-press", "machine-shoulder", "ohp"],
  vPull: ["lat-pulldown", "assisted-pullup", "neutral-pulldown", "single-arm-pulldown", "pullup"],
  singleLeg: ["split-squat", "step-up", "reverse-lunge", "bulgarian"],
  shoulders: ["face-pull", "reverse-fly", "lateral-raise", "cable-ext-rot"],
  biceps: ["db-curl", "hammer-curl", "cable-curl", "incline-curl"],
  triceps: ["pushdown", "overhead-ext", "db-skull", "dips-assisted"],
  core: ["dead-bug", "pallof", "plank", "woodchop", "side-plank", "hanging-knee"],
  carry: ["farmer-carry", "suitcase-carry"],
};

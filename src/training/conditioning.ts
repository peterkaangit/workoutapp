// Conditioning plans: run, bike and row ladders that start easy and build
// slowly. The app suggests the next rung only when the last one felt
// manageable, and never moves up more than once a week per activity.

import type { CardioSession, Modality, Profile } from "../data/types";

export type Zone = "z2" | "z3" | "z4" | "mixed";

export interface CardioWorkout {
  id: string;
  modality: Exclude<Modality, "other">;
  level: number;
  name: string;
  minutes: number;
  zone: Zone;
  steps: string[];
}

const W = (w: CardioWorkout) => w;

export const CARDIO_WORKOUTS: CardioWorkout[] = [
  // Running: rebuild tendons and joints with walk-run first.
  W({ id: "run-1", modality: "run", level: 1, name: "Walk-run 1", minutes: 30, zone: "z2", steps: ["5 min brisk walk", "8 × (1 min easy jog + 90 s walk)", "5 min walk"] }),
  W({ id: "run-2", modality: "run", level: 2, name: "Walk-run 2", minutes: 30, zone: "z2", steps: ["5 min brisk walk", "6 × (2 min easy jog + 1 min walk)", "5 min walk"] }),
  W({ id: "run-3", modality: "run", level: 3, name: "Walk-run 3", minutes: 30, zone: "z2", steps: ["5 min brisk walk", "5 × (3 min easy jog + 1 min walk)", "5 min walk"] }),
  W({ id: "run-4", modality: "run", level: 4, name: "Walk-run 4", minutes: 34, zone: "z2", steps: ["5 min brisk walk", "4 × (5 min easy jog + 1 min walk)", "5 min walk"] }),
  W({ id: "run-5", modality: "run", level: 5, name: "Easy 20", minutes: 25, zone: "z2", steps: ["5 min walk", "20 min continuous easy run (you can talk in full sentences)"] }),
  W({ id: "run-6", modality: "run", level: 6, name: "Easy 25", minutes: 30, zone: "z2", steps: ["5 min walk", "25 min easy run"] }),
  W({ id: "run-7", modality: "run", level: 7, name: "Easy 30", minutes: 35, zone: "z2", steps: ["5 min walk", "30 min easy run in zone 2"] }),
  W({ id: "run-8", modality: "run", level: 8, name: "Easy 30 + strides", minutes: 38, zone: "mixed", steps: ["30 min easy run", "6 × 20 s relaxed fast strides, walk back between", "5 min walk"] }),
  W({ id: "run-9", modality: "run", level: 9, name: "Easy 35", minutes: 40, zone: "z2", steps: ["5 min walk", "35 min easy run"] }),
  W({ id: "run-10", modality: "run", level: 10, name: "Tempo intro", minutes: 40, zone: "z3", steps: ["10 min easy", "3 × (5 min comfortably hard + 2 min easy)", "5 min easy"] }),
  W({ id: "run-11", modality: "run", level: 11, name: "Easy 40", minutes: 45, zone: "z2", steps: ["40 min easy run", "5 min walk"] }),
  W({ id: "run-12", modality: "run", level: 12, name: "Steady tempo", minutes: 40, zone: "z3", steps: ["10 min easy", "15 min steady (zone 3)", "10 min easy", "5 min walk"] }),

  // Gym bike: low impact, great for heart-rate work.
  W({ id: "bike-1", modality: "bike", level: 1, name: "Zone 2 · 25", minutes: 25, zone: "z2", steps: ["5 min easy spin", "20 min steady zone 2", "Cool down until HR settles"] }),
  W({ id: "bike-2", modality: "bike", level: 2, name: "Zone 2 · 30", minutes: 30, zone: "z2", steps: ["5 min easy spin", "25 min steady zone 2"] }),
  W({ id: "bike-3", modality: "bike", level: 3, name: "Zone 2 · 35", minutes: 35, zone: "z2", steps: ["5 min easy spin", "30 min steady zone 2"] }),
  W({ id: "bike-4", modality: "bike", level: 4, name: "Wake-up minutes", minutes: 30, zone: "mixed", steps: ["10 min easy", "5 × (1 min hard-ish + 2 min easy)", "5 min easy"] }),
  W({ id: "bike-5", modality: "bike", level: 5, name: "Zone 2 · 40", minutes: 40, zone: "z2", steps: ["5 min easy spin", "35 min steady zone 2"] }),
  W({ id: "bike-6", modality: "bike", level: 6, name: "3 × 4 min", minutes: 35, zone: "z4", steps: ["10 min easy", "3 × (4 min hard, zone 4 + 3 min easy)", "5 min easy"] }),
  W({ id: "bike-7", modality: "bike", level: 7, name: "Zone 2 · 45", minutes: 45, zone: "z2", steps: ["5 min easy spin", "40 min steady zone 2"] }),
  W({ id: "bike-8", modality: "bike", level: 8, name: "4 × 4 min", minutes: 40, zone: "z4", steps: ["10 min easy", "4 × (4 min hard, zone 4 + 3 min easy)", "5 min easy"] }),

  // Rowing machine: you know this one. The trap is going too hard too soon.
  W({ id: "row-1", modality: "row", level: 1, name: "Steady 20", minutes: 20, zone: "z2", steps: ["20 min at rate 18-20, conversational", "Technique over power. No sprint finish."] }),
  W({ id: "row-2", modality: "row", level: 2, name: "Steady 25", minutes: 25, zone: "z2", steps: ["25 min at rate 20, conversational"] }),
  W({ id: "row-3", modality: "row", level: 3, name: "Steady 30", minutes: 30, zone: "z2", steps: ["30 min at rate 20, zone 2"] }),
  W({ id: "row-4", modality: "row", level: 4, name: "4 × 5 min", minutes: 32, zone: "z3", steps: ["5 min easy", "4 × (5 min at rate 22, firm + 2 min easy)", "Easy until HR settles"] }),
  W({ id: "row-5", modality: "row", level: 5, name: "Steady 35", minutes: 35, zone: "z2", steps: ["35 min at rate 20, zone 2"] }),
  W({ id: "row-6", modality: "row", level: 6, name: "6 × 500 m", minutes: 35, zone: "z4", steps: ["8 min easy", "6 × 500 m moderate-hard (not race pace!) + 2 min easy", "5 min easy"] }),
  W({ id: "row-7", modality: "row", level: 7, name: "Steady 40", minutes: 40, zone: "z2", steps: ["40 min at rate 20, zone 2"] }),
  W({ id: "row-8", modality: "row", level: 8, name: "3 × 10 min ladder", minutes: 40, zone: "z3", steps: ["5 min easy", "3 × 10 min at rate 20 / 22 / 24, 2 min easy between"] }),
];

export const WORKOUT_BY_ID: Record<string, CardioWorkout> = Object.fromEntries(
  CARDIO_WORKOUTS.map((w) => [w.id, w]),
);

export function workoutsFor(m: Exclude<Modality, "other">): CardioWorkout[] {
  return CARDIO_WORKOUTS.filter((w) => w.modality === m).sort((a, b) => a.level - b.level);
}

export const MODALITY_LABEL: Record<Modality, string> = {
  run: "Run",
  bike: "Bike",
  row: "Row",
  other: "Other",
};

export interface CardioSuggestion {
  workout: CardioWorkout;
  reason: string;
}

/** Suggest the next workout on a ladder based on how recent sessions went. */
export function suggestNext(
  modality: Exclude<Modality, "other">,
  sessions: CardioSession[],
  now = new Date(),
): CardioSuggestion {
  const ladder = workoutsFor(modality);
  const mine = sessions
    .filter((s) => s.modality === modality && s.workoutId && WORKOUT_BY_ID[s.workoutId])
    .sort((a, b) => b.performedAt.localeCompare(a.performedAt));

  if (mine.length === 0) {
    return { workout: ladder[0], reason: "Start here. Easy is the point." };
  }

  const last = mine[0];
  const lastWorkout = WORKOUT_BY_ID[last.workoutId!];
  const idx = ladder.findIndex((w) => w.id === lastWorkout.id);
  const daysSince = (now.getTime() - new Date(last.performedAt).getTime()) / 86_400_000;

  if (daysSince > 21) {
    const back = ladder[Math.max(0, idx - 2)];
    return { workout: back, reason: "It's been a few weeks, so step back a little." };
  }
  if (!last.completedAsPlanned || (last.effort ?? 5) >= 8) {
    return { workout: lastWorkout, reason: "Repeat this one until it feels comfortable." };
  }
  // First time this level was reached: don't move up again within 6 days.
  const firstAtLevel = mine.filter((s) => s.workoutId === lastWorkout.id).pop()!;
  const daysAtLevel = (now.getTime() - new Date(firstAtLevel.performedAt).getTime()) / 86_400_000;
  if (daysAtLevel < 6 && mine.filter((s) => s.workoutId === lastWorkout.id).length < 2) {
    return { workout: lastWorkout, reason: "Felt good. One more at this level before moving up." };
  }
  if (idx >= ladder.length - 1) {
    return { workout: lastWorkout, reason: "Top of the ladder. Keep it up or ask for a new plan." };
  }
  return { workout: ladder[idx + 1], reason: "Last one felt manageable. Next step up." };
}

// Heart-rate zones -----------------------------------------------------------

export function age(profile: Profile, now = new Date()): number {
  return now.getFullYear() - profile.birthYear;
}

/** Tanaka formula (208 − 0.7 × age), unless you've measured your own max. */
export function maxHr(profile: Profile, now = new Date()): number {
  return profile.maxHrOverride ?? Math.round(208 - 0.7 * age(profile, now));
}

export const ZONE_RANGES: Record<Exclude<Zone, "mixed">, [number, number]> = {
  z2: [0.6, 0.7],
  z3: [0.7, 0.8],
  z4: [0.8, 0.9],
};

export const ZONE_LABEL: Record<Zone, string> = {
  z2: "Zone 2 · easy, can chat",
  z3: "Zone 3 · steady, short sentences",
  z4: "Zone 4 · hard, a few words",
  mixed: "Mostly easy with short efforts",
};

export function zoneBpm(profile: Profile, zone: Zone): [number, number] | null {
  if (zone === "mixed") return null;
  const m = maxHr(profile);
  const [lo, hi] = ZONE_RANGES[zone];
  return [Math.round(m * lo), Math.round(m * hi)];
}

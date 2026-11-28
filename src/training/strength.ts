// Strength program engine.
//
// Philosophy (tuned for a returning, strong-but-injury-prone lifter):
// - Progress is counted in *sessions done*, not calendar weeks. Miss a week
//   and the plan simply waits for you instead of jumping ahead.
// - Each block = 4 "weeks" of sessions: 3 build weeks + 1 deload week.
// - Block 0 is a gentle re-entry: fewer sets, higher reps, lots in the tank.
// - Every new block rotates exercise variations for variety.
// - Weight suggestions use your last performance but are capped at +5% per
//   session, so the "ex-rower" instinct to jump weights is held back.

import type { AppData, CheckIn, Feel, LoggedExercise, StrengthSession } from "../data/types";
import { EXERCISE_BY_ID, POOLS, type Exercise, type Pattern, type Role } from "./exercises";

export const WEEKS_PER_BLOCK = 4;

interface Slot {
  pattern: Pattern;
  role: Role;
  /** Offset into the pattern pool so different sessions pick different variations. */
  offset: number;
}

/** Session templates. Two-day plans use A + B, three-day plans add C. */
const TEMPLATES: Record<string, Slot[]> = {
  A: [
    { pattern: "squat", role: "main", offset: 0 },
    { pattern: "hPush", role: "main", offset: 0 },
    { pattern: "vPull", role: "main", offset: 0 },
    { pattern: "shoulders", role: "accessory", offset: 0 },
    { pattern: "biceps", role: "accessory", offset: 0 },
    { pattern: "core", role: "accessory", offset: 0 },
  ],
  B: [
    { pattern: "hinge", role: "main", offset: 0 },
    { pattern: "vPush", role: "main", offset: 0 },
    { pattern: "hPull", role: "main", offset: 0 },
    { pattern: "singleLeg", role: "accessory", offset: 0 },
    { pattern: "triceps", role: "accessory", offset: 0 },
    { pattern: "core", role: "accessory", offset: 1 },
  ],
  C: [
    { pattern: "squat", role: "main", offset: 2 },
    { pattern: "hPush", role: "main", offset: 2 },
    { pattern: "hPull", role: "main", offset: 2 },
    { pattern: "hinge", role: "accessory", offset: 1 },
    { pattern: "biceps", role: "accessory", offset: 2 },
    { pattern: "carry", role: "accessory", offset: 0 },
  ],
};

export interface WeekScheme {
  label: string;
  note: string;
  main: { sets: number; reps: [number, number] };
  accessory: { sets: number; reps: [number, number] };
  /** Reps in reserve: how many more reps you could have done. */
  rir: number;
  deload: boolean;
}

const BLOCK0: WeekScheme[] = [
  { label: "Re-entry", note: "Learn the movements again. Finish every set feeling you could do 4 more.", main: { sets: 2, reps: [12, 15] }, accessory: { sets: 2, reps: [12, 15] }, rir: 4, deload: false },
  { label: "Re-entry", note: "Same work, slightly more focus. Still leave 3-4 reps in the tank.", main: { sets: 2, reps: [12, 15] }, accessory: { sets: 2, reps: [12, 15] }, rir: 3, deload: false },
  { label: "Build", note: "Third set comes in. Smooth reps only.", main: { sets: 3, reps: [10, 12] }, accessory: { sets: 2, reps: [12, 15] }, rir: 3, deload: false },
  { label: "Deload", note: "Lighter week on purpose. This is where your joints catch up.", main: { sets: 2, reps: [10, 12] }, accessory: { sets: 1, reps: [12, 15] }, rir: 5, deload: true },
];

const BLOCK_N: WeekScheme[] = [
  { label: "Build", note: "New exercises this block. Find your weights, leave 3 in the tank.", main: { sets: 3, reps: [10, 12] }, accessory: { sets: 2, reps: [12, 15] }, rir: 3, deload: false },
  { label: "Build", note: "A little heavier, a little fewer reps.", main: { sets: 3, reps: [8, 10] }, accessory: { sets: 3, reps: [10, 12] }, rir: 2, deload: false },
  { label: "Push", note: "Heaviest week of the block. Still stop 2 reps short of failure.", main: { sets: 3, reps: [6, 8] }, accessory: { sets: 3, reps: [10, 12] }, rir: 2, deload: false },
  { label: "Deload", note: "Back off so the next block can go further. Lighter and shorter.", main: { sets: 2, reps: [8, 10] }, accessory: { sets: 2, reps: [10, 12] }, rir: 4, deload: true },
];

export function weekScheme(blockIndex: number, weekInBlock: number): WeekScheme {
  const table = blockIndex === 0 ? BLOCK0 : BLOCK_N;
  return table[Math.min(weekInBlock, table.length - 1)];
}

export function sessionKeys(daysPerWeek: 2 | 3): string[] {
  return daysPerWeek === 3 ? ["A", "B", "C"] : ["A", "B"];
}

export interface Position {
  blockIndex: number;
  weekInBlock: number;
  sessionKey: string;
  /** Sessions completed so far. */
  completed: number;
}

/** Where you are in the program, based on sessions completed. */
export function currentPosition(sessionsDone: number, daysPerWeek: 2 | 3): Position {
  const keys = sessionKeys(daysPerWeek);
  const weekNumber = Math.floor(sessionsDone / daysPerWeek);
  return {
    blockIndex: Math.floor(weekNumber / WEEKS_PER_BLOCK),
    weekInBlock: weekNumber % WEEKS_PER_BLOCK,
    sessionKey: keys[sessionsDone % daysPerWeek],
    completed: sessionsDone,
  };
}

export function exerciseForSlot(slot: Slot, blockIndex: number): Exercise {
  const pool = POOLS[slot.pattern];
  const id = pool[(blockIndex + slot.offset) % pool.length];
  return EXERCISE_BY_ID[id];
}

// ---------------------------------------------------------------------------
// Load suggestions
// ---------------------------------------------------------------------------

const RIR_FROM_FEEL: Record<Feel, number> = { easy: 4, good: 2.5, hard: 1, pain: 1 };

/** Estimated one-rep max (Epley), counting reps you had left in the tank. */
export function estimate1RM(weight: number, reps: number, rir = 0): number {
  return weight * (1 + (reps + rir) / 30);
}

export function roundDown(weight: number, increment: number): number {
  if (increment <= 0) return Math.max(0, Math.round(weight));
  return Math.max(0, Math.floor(weight / increment + 1e-9) * increment);
}

export interface Suggestion {
  weightKg: number | null;
  reason: string;
  firstTime: boolean;
}

export interface HistoryEntry {
  date: string;
  exercise: LoggedExercise;
}

export function historyFor(exerciseId: string, sessions: StrengthSession[]): HistoryEntry[] {
  return sessions
    .flatMap((s) =>
      s.exercises
        .filter((e) => e.exerciseId === exerciseId && e.sets.some((x) => x.done))
        .map((e) => ({ date: s.performedAt, exercise: e })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function suggestLoad(opts: {
  exercise: Exercise;
  history: HistoryEntry[];
  targetReps: [number, number];
  rir: number;
  deload: boolean;
  bodyWeightKg: number;
  easyDay: boolean;
}): Suggestion {
  const { exercise, history, targetReps, rir, deload, bodyWeightKg, easyDay } = opts;
  const inc = exercise.increment;

  if (exercise.increment === 0) {
    return { weightKg: null, reason: "Bodyweight. Focus on clean reps.", firstTime: history.length === 0 };
  }

  const last = history[0];
  if (!last) {
    if (exercise.startFraction === 0) {
      return { weightKg: null, reason: "First time: choose a weight that feels easy for the target reps.", firstTime: true };
    }
    let guess = bodyWeightKg * exercise.startFraction;
    if (easyDay) guess *= 0.9;
    return {
      weightKg: roundDown(guess, inc),
      reason: "Starting guess. If it feels heavy, drop it. You should have 4+ reps left.",
      firstTime: true,
    };
  }

  const doneSets = last.exercise.sets.filter((s) => s.done && s.weightKg != null && s.reps != null);
  if (doneSets.length === 0) {
    return { weightKg: null, reason: "Use what felt right last time.", firstTime: false };
  }
  const lastWeight = Math.max(...doneSets.map((s) => s.weightKg as number));
  const feel = last.exercise.feel ?? "good";
  const best1RM = Math.max(
    ...doneSets.map((s) => estimate1RM(s.weightKg as number, s.reps as number, RIR_FROM_FEEL[feel])),
  );

  // Weight that should give the bottom of the rep range with the planned reserve.
  let target = best1RM / (1 + (targetReps[0] + rir) / 30);
  let reason = "";

  // Never more than +5%, except one minimum increment when that's at most +10%
  // (e.g. 20kg -> 22kg dumbbells). Small jumps only.
  const stepAllowed = inc <= lastWeight * 0.1;
  const maxAllowed = Math.max(lastWeight * 1.05, stepAllowed ? lastWeight + inc : lastWeight);

  const lastRange = last.exercise.targetReps;
  const topSetReps = doneSets.filter((s) => s.weightKg === lastWeight).map((s) => s.reps as number);
  const hitTop = topSetReps.length > 0 && topSetReps.every((r) => r >= lastRange[1]);
  const missedBottom = topSetReps.some((r) => r < lastRange[0]);

  if (feel === "pain") {
    target = Math.min(target, lastWeight * 0.85);
    reason = "Last time hurt, so this is lighter. Skip or swap it if it still hurts.";
  } else if (deload) {
    target = Math.min(target, lastWeight * 0.85);
    reason = "Deload week: lighter on purpose.";
  } else if (feel === "hard" || missedBottom) {
    target = Math.min(target, lastWeight);
    reason = "Same weight. Own it before adding more.";
  } else if (hitTop) {
    target = stepAllowed ? lastWeight + inc : lastWeight;
    reason = stepAllowed ? "You hit the top of the range. Small step up." : "Hit the top. Add a rep or two before adding weight.";
  } else {
    target = Math.min(target, maxAllowed);
    reason = target > lastWeight ? "Fewer reps this week, so slightly heavier." : "Aim for more reps at about the same weight.";
  }

  if (easyDay) {
    target *= 0.9;
    reason = "Easy day: about 10% lighter. " + reason;
  }

  target = Math.min(target, maxAllowed);
  // Round down to a loadable weight, but don't let rounding alone drop you
  // below the weight you already used when the plan is to hold or go up.
  const rounded = target >= lastWeight ? Math.max(lastWeight, roundDown(target, inc)) : roundDown(target, inc);
  return { weightKg: rounded, reason, firstTime: false };
}

// ---------------------------------------------------------------------------
// Building a session plan
// ---------------------------------------------------------------------------

export interface PlannedExercise {
  slotIndex: number;
  pattern: Pattern;
  role: Role;
  exercise: Exercise;
  sets: number;
  reps: [number, number];
  rir: number;
  suggestion: Suggestion;
}

export interface SessionPlan {
  position: Position;
  scheme: WeekScheme;
  easyDay: boolean;
  exercises: PlannedExercise[];
}

export function latestBodyWeight(data: AppData): number {
  const withWeight = data.body
    .filter((b) => b.weightKg != null)
    .sort((a, b) => b.measuredOn.localeCompare(a.measuredOn));
  return withWeight[0]?.weightKg ?? data.profile.startingBodyWeightKg;
}

export function daysSinceLastStrength(data: AppData, now = new Date()): number | null {
  if (data.strength.length === 0) return null;
  const last = data.strength.map((s) => s.performedAt).sort().pop()!;
  return Math.floor((now.getTime() - new Date(last).getTime()) / 86_400_000);
}

export function planExercise(
  data: AppData,
  slotIndex: number,
  pattern: Pattern,
  role: Role,
  exercise: Exercise,
  scheme: WeekScheme,
  easyDay: boolean,
): PlannedExercise {
  const base = role === "main" ? scheme.main : scheme.accessory;
  const sets = easyDay ? Math.max(1, base.sets - 1) : base.sets;
  const rir = scheme.rir + (easyDay ? 1 : 0);
  const reps: [number, number] = exercise.measure === "seconds" ? [30, 45] : base.reps;
  return {
    slotIndex,
    pattern,
    role,
    exercise,
    sets,
    reps,
    rir,
    suggestion: suggestLoad({
      exercise,
      history: historyFor(exercise.id, data.strength),
      targetReps: reps,
      rir,
      deload: scheme.deload,
      bodyWeightKg: latestBodyWeight(data),
      easyDay,
    }),
  };
}

export function buildSessionPlan(data: AppData, checkIn: CheckIn, now = new Date()): SessionPlan {
  const position = currentPosition(data.strength.length, data.profile.strengthDaysPerWeek);
  const scheme = weekScheme(position.blockIndex, position.weekInBlock);
  const gap = daysSinceLastStrength(data, now);
  const easyDay = checkIn === "achy" || (gap != null && gap >= 14);
  const slots = TEMPLATES[position.sessionKey];
  return {
    position,
    scheme,
    easyDay,
    exercises: slots.map((slot, i) =>
      planExercise(data, i, slot.pattern, slot.role, exerciseForSlot(slot, position.blockIndex), scheme, easyDay),
    ),
  };
}

/** Preview of the next session's exercise names for the home screen. */
export function previewNextSession(data: AppData) {
  const position = currentPosition(data.strength.length, data.profile.strengthDaysPerWeek);
  const scheme = weekScheme(position.blockIndex, position.weekInBlock);
  const names = TEMPLATES[position.sessionKey].map((slot) => exerciseForSlot(slot, position.blockIndex).name);
  return { position, scheme, names };
}

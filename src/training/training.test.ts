import { describe, expect, it } from "vitest";
import { EXERCISE_BY_ID, POOLS } from "./exercises";
import { buildSessionPlan, currentPosition, suggestLoad, weekScheme, type HistoryEntry } from "./strength";
import { suggestNext } from "./conditioning";
import { DEFAULT_PROFILE, type AppData, type CardioSession, type Feel } from "../data/types";

const bench = EXERCISE_BY_ID["bb-bench"];
const db = EXERCISE_BY_ID["db-bench"];

function hist(weight: number, reps: number[], range: [number, number], feel: Feel = "good"): HistoryEntry[] {
  return [
    {
      date: "2026-11-20T10:00:00Z",
      exercise: {
        exerciseId: "x",
        targetSets: reps.length,
        targetReps: range,
        targetRir: 3,
        feel,
        sets: reps.map((r) => ({ weightKg: weight, reps: r, done: true })),
      },
    },
  ];
}

const base = { targetReps: [10, 12] as [number, number], rir: 3, deload: false, bodyWeightKg: 85, easyDay: false };

describe("pool references", () => {
  it("every pool id exists in the library", () => {
    for (const ids of Object.values(POOLS)) for (const id of ids) expect(EXERCISE_BY_ID[id]).toBeDefined();
  });
});

describe("program position", () => {
  it("counts sessions, not calendar weeks", () => {
    expect(currentPosition(0, 2)).toMatchObject({ blockIndex: 0, weekInBlock: 0, sessionKey: "A" });
    expect(currentPosition(3, 2)).toMatchObject({ blockIndex: 0, weekInBlock: 1, sessionKey: "B" });
    expect(currentPosition(8, 2)).toMatchObject({ blockIndex: 1, weekInBlock: 0, sessionKey: "A" });
    expect(currentPosition(5, 3)).toMatchObject({ weekInBlock: 1, sessionKey: "C" });
  });
  it("starts gently and deloads every fourth week", () => {
    expect(weekScheme(0, 0).main.sets).toBe(2);
    expect(weekScheme(0, 0).rir).toBeGreaterThanOrEqual(4);
    expect(weekScheme(0, 3).deload).toBe(true);
    expect(weekScheme(2, 3).deload).toBe(true);
  });
});

describe("load suggestions", () => {
  it("gives a conservative first-time guess", () => {
    const s = suggestLoad({ ...base, exercise: bench, history: [] });
    expect(s.firstTime).toBe(true);
    expect(s.weightKg).toBe(37.5); // 85 * 0.45 = 38.25 -> rounded down
  });

  it("never jumps more than 5% (or one small increment)", () => {
    const s = suggestLoad({ ...base, exercise: bench, history: hist(60, [12, 12, 12], [10, 12], "easy") });
    expect(s.weightKg).toBeLessThanOrEqual(62.5);
    expect(s.weightKg).toBeGreaterThan(60);
  });

  it("holds the weight when last session was hard", () => {
    const s = suggestLoad({ ...base, exercise: bench, history: hist(60, [10, 9, 8], [10, 12], "hard") });
    expect(s.weightKg).toBeLessThanOrEqual(60);
  });

  it("backs off after pain", () => {
    const s = suggestLoad({ ...base, exercise: bench, history: hist(60, [12, 12], [10, 12], "pain") });
    expect(s.weightKg).toBeLessThanOrEqual(51);
  });

  it("goes lighter in a deload week", () => {
    const s = suggestLoad({ ...base, deload: true, exercise: bench, history: hist(60, [12, 12], [10, 12]) });
    expect(s.weightKg).toBeLessThan(60);
  });

  it("allows one dumbbell step when that is under 10%", () => {
    const s = suggestLoad({ ...base, exercise: db, history: hist(24, [12, 12, 12], [10, 12]) });
    expect(s.weightKg).toBe(26);
  });

  it("holds small dumbbells rather than a big percentage jump", () => {
    const s = suggestLoad({ ...base, exercise: db, history: hist(12, [12, 12], [10, 12]) });
    expect(s.weightKg).toBe(12);
  });
});

describe("session plans", () => {
  const data: AppData = { profile: DEFAULT_PROFILE, strength: [], cardio: [], body: [] };
  it("builds six exercises", () => {
    expect(buildSessionPlan(data, "fresh").exercises).toHaveLength(6);
  });
  it("drops a set and lightens on an achy day", () => {
    const normal = buildSessionPlan(data, "fresh");
    const achy = buildSessionPlan(data, "achy");
    expect(achy.easyDay).toBe(true);
    expect(achy.exercises[0].sets).toBeLessThanOrEqual(normal.exercises[0].sets);
  });
});

describe("conditioning ladder", () => {
  const mk = (id: string, daysAgo: number, effort: number, ok = true): CardioSession => ({
    id: id + daysAgo,
    performedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    modality: "run",
    workoutId: id,
    durationMin: 30,
    distanceKm: null,
    avgHr: null,
    maxHr: null,
    effort,
    completedAsPlanned: ok,
    notes: "",
  });
  it("starts at level 1", () => {
    expect(suggestNext("run", []).workout.id).toBe("run-1");
  });
  it("repeats when it was hard", () => {
    expect(suggestNext("run", [mk("run-2", 8, 6), mk("run-2", 2, 8)]).workout.id).toBe("run-2");
  });
  it("moves up after a comfortable repeat", () => {
    expect(suggestNext("run", [mk("run-2", 8, 6), mk("run-2", 2, 6)]).workout.id).toBe("run-3");
  });
  it("does one more at a new level before moving up", () => {
    expect(suggestNext("run", [mk("run-3", 2, 5)]).workout.id).toBe("run-3");
  });
});

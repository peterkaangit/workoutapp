// The shapes of everything the app stores. The same shapes are used whether
// data lives in Supabase (the cloud database) or in this browser (demo mode).

export type Feel = "easy" | "good" | "hard" | "pain";
export type CheckIn = "fresh" | "sore" | "achy";
export type Modality = "run" | "bike" | "row" | "other";

export interface Profile {
  displayName: string;
  birthYear: number;
  strengthDaysPerWeek: 2 | 3;
  conditioningPerWeek: 1 | 2;
  /** Optional measured max heart rate; otherwise estimated from age. */
  maxHrOverride?: number;
  /** Used for first-time weight suggestions when no weigh-in exists yet. */
  startingBodyWeightKg: number;
}

export interface LoggedSet {
  weightKg: number | null;
  reps: number | null;
  done: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  /** What we asked for, saved so progression can compare against it later. */
  targetSets: number;
  targetReps: [number, number];
  targetRir: number;
  feel?: Feel;
  sets: LoggedSet[];
}

export interface StrengthSession {
  id: string;
  performedAt: string; // ISO datetime
  blockIndex: number;
  weekInBlock: number; // 0-based
  sessionKey: string; // "A" | "B" | "C"
  checkIn: CheckIn;
  effort: number | null; // 1-10 session RPE
  protein: boolean;
  notes: string;
  exercises: LoggedExercise[];
}

export interface CardioSession {
  id: string;
  performedAt: string;
  modality: Modality;
  workoutId: string | null; // id from the conditioning plan, null for free sessions
  durationMin: number;
  distanceKm: number | null;
  avgHr: number | null;
  maxHr: number | null;
  effort: number | null; // 1-10
  completedAsPlanned: boolean;
  notes: string;
}

export interface BodyEntry {
  id: string;
  measuredOn: string; // YYYY-MM-DD
  weightKg: number | null;
  restingHr: number | null;
  notes: string;
}

export interface AppData {
  profile: Profile;
  strength: StrengthSession[];
  cardio: CardioSession[];
  body: BodyEntry[];
}

export const DEFAULT_PROFILE: Profile = {
  displayName: "Peter",
  birthYear: 1987,
  strengthDaysPerWeek: 2,
  conditioningPerWeek: 1,
  startingBodyWeightKg: 85,
};

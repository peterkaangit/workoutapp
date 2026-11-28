// The "store" is the one place that knows where data lives.
// - LocalStore: browser storage (demo mode, no account needed)
// - SupabaseStore: the cloud database (your real data, synced across devices)
// The rest of the app doesn't care which one is in use.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PROFILE,
  type AppData,
  type BodyEntry,
  type CardioSession,
  type Profile,
  type StrengthSession,
} from "./types";

export type Collection = "strength" | "cardio" | "body";
type RowOf<C extends Collection> = C extends "strength"
  ? StrengthSession
  : C extends "cardio"
    ? CardioSession
    : BodyEntry;

export interface Store {
  loadAll(): Promise<AppData>;
  saveProfile(p: Profile): Promise<void>;
  upsert<C extends Collection>(c: C, row: RowOf<C>): Promise<void>;
  remove(c: Collection, id: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Local (demo) store
// ---------------------------------------------------------------------------

const LOCAL_KEY = "rebuild:data:v1";

export class LocalStore implements Store {
  private read(): AppData {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppData;
        return { ...parsed, profile: { ...DEFAULT_PROFILE, ...parsed.profile } };
      }
    } catch {
      /* storage blocked or corrupt: start fresh */
    }
    return { profile: DEFAULT_PROFILE, strength: [], cardio: [], body: [] };
  }
  private write(d: AppData) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(d));
    } catch {
      /* ignore */
    }
  }
  async loadAll() {
    return this.read();
  }
  async saveProfile(p: Profile) {
    const d = this.read();
    this.write({ ...d, profile: p });
  }
  async upsert<C extends Collection>(c: C, row: RowOf<C>) {
    const d = this.read();
    const list = d[c] as RowOf<C>[];
    const i = list.findIndex((r) => r.id === row.id);
    if (i >= 0) list[i] = row;
    else list.push(row);
    this.write(d);
  }
  async remove(c: Collection, id: string) {
    const d = this.read();
    (d[c] as { id: string }[]) = (d[c] as { id: string }[]).filter((r) => r.id !== id);
    this.write(d);
  }
}

// ---------------------------------------------------------------------------
// Supabase store: converts between app shapes (camelCase) and table columns
// (snake_case). user_id is filled in by the database from your login.
// ---------------------------------------------------------------------------

const TABLE: Record<Collection, string> = {
  strength: "strength_sessions",
  cardio: "cardio_sessions",
  body: "body_entries",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const toRow = {
  strength: (s: StrengthSession) => ({
    id: s.id,
    performed_at: s.performedAt,
    block_index: s.blockIndex,
    week_in_block: s.weekInBlock,
    session_key: s.sessionKey,
    check_in: s.checkIn,
    effort: s.effort,
    protein: s.protein,
    notes: s.notes,
    exercises: s.exercises,
  }),
  cardio: (c: CardioSession) => ({
    id: c.id,
    performed_at: c.performedAt,
    modality: c.modality,
    workout_id: c.workoutId,
    duration_min: c.durationMin,
    distance_km: c.distanceKm,
    avg_hr: c.avgHr,
    max_hr: c.maxHr,
    effort: c.effort,
    completed_as_planned: c.completedAsPlanned,
    notes: c.notes,
  }),
  body: (b: BodyEntry) => ({
    id: b.id,
    measured_on: b.measuredOn,
    weight_kg: b.weightKg,
    resting_hr: b.restingHr,
    notes: b.notes,
  }),
};

const num = (v: any): number | null => (v == null ? null : Number(v));

const fromRow = {
  strength: (r: any): StrengthSession => ({
    id: r.id,
    performedAt: r.performed_at,
    blockIndex: r.block_index,
    weekInBlock: r.week_in_block,
    sessionKey: r.session_key,
    checkIn: r.check_in,
    effort: r.effort,
    protein: r.protein,
    notes: r.notes,
    exercises: r.exercises,
  }),
  cardio: (r: any): CardioSession => ({
    id: r.id,
    performedAt: r.performed_at,
    modality: r.modality,
    workoutId: r.workout_id,
    durationMin: Number(r.duration_min),
    distanceKm: num(r.distance_km),
    avgHr: r.avg_hr,
    maxHr: r.max_hr,
    effort: r.effort,
    completedAsPlanned: r.completed_as_planned,
    notes: r.notes,
  }),
  body: (r: any): BodyEntry => ({
    id: r.id,
    measuredOn: r.measured_on,
    weightKg: num(r.weight_kg),
    restingHr: r.resting_hr,
    notes: r.notes,
  }),
};

export class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}

  async loadAll(): Promise<AppData> {
    const [profile, strength, cardio, body] = await Promise.all([
      this.db.from("profiles").select("data").maybeSingle(),
      this.db.from(TABLE.strength).select("*").order("performed_at"),
      this.db.from(TABLE.cardio).select("*").order("performed_at"),
      this.db.from(TABLE.body).select("*").order("measured_on"),
    ]);
    for (const r of [profile, strength, cardio, body]) if (r.error) throw r.error;
    return {
      profile: { ...DEFAULT_PROFILE, ...((profile.data?.data as Partial<Profile>) ?? {}) },
      strength: (strength.data ?? []).map(fromRow.strength),
      cardio: (cardio.data ?? []).map(fromRow.cardio),
      body: (body.data ?? []).map(fromRow.body),
    };
  }

  async saveProfile(p: Profile) {
    const { data: u } = await this.db.auth.getUser();
    const { error } = await this.db
      .from("profiles")
      .upsert({ user_id: u.user?.id, data: p, updated_at: new Date().toISOString() });
    if (error) throw error;
  }

  async upsert<C extends Collection>(c: C, row: RowOf<C>) {
    const mapped = (toRow[c] as (r: any) => object)(row);
    const { error } = await this.db.from(TABLE[c]).upsert(mapped);
    if (error) throw error;
  }

  async remove(c: Collection, id: string) {
    const { error } = await this.db.from(TABLE[c]).delete().eq("id", id);
    if (error) throw error;
  }
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Fallback for non-HTTPS local testing
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (ch) =>
    (Number(ch) ^ ((Math.random() * 16) >> (Number(ch) / 4))).toString(16),
  );
}

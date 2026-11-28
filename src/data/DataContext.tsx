import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LocalStore, SupabaseStore, type Collection, type Store } from "./store";
import { supabase } from "../lib/supabase";
import type { AppData, BodyEntry, CardioSession, Profile, StrengthSession } from "./types";

interface DataApi {
  data: AppData;
  saving: boolean;
  error: string | null;
  saveProfile(p: Profile): Promise<void>;
  saveStrength(s: StrengthSession): Promise<void>;
  saveCardio(c: CardioSession): Promise<void>;
  saveBody(b: BodyEntry): Promise<void>;
  remove(c: Collection, id: string): Promise<void>;
}

const Ctx = createContext<DataApi | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const store: Store = useMemo(() => (supabase ? new SupabaseStore(supabase) : new LocalStore()), []);
  const [data, setData] = useState<AppData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    store
      .loadAll()
      .then(setData)
      .catch((e) => setError(String(e.message ?? e)));
  }, [store]);

  // Update the screen immediately, then save in the background.
  const run = useCallback(async (update: (d: AppData) => AppData, persist: () => Promise<void>) => {
    setData((d) => (d ? update(d) : d));
    setSaving(true);
    setError(null);
    try {
      await persist();
    } catch (e) {
      setError("Couldn't save: " + String((e as Error).message ?? e));
    } finally {
      setSaving(false);
    }
  }, []);

  const upsertIn = <T extends { id: string }>(list: T[], row: T) =>
    list.some((r) => r.id === row.id) ? list.map((r) => (r.id === row.id ? row : r)) : [...list, row];

  if (error && !data) {
    return (
      <div className="center-screen">
        <p className="muted">Couldn't load your data.</p>
        <p className="small">{error}</p>
      </div>
    );
  }
  if (!data) return <div className="center-screen muted">Loading…</div>;

  const api: DataApi = {
    data,
    saving,
    error,
    saveProfile: (p) => run((d) => ({ ...d, profile: p }), () => store.saveProfile(p)),
    saveStrength: (s) => run((d) => ({ ...d, strength: upsertIn(d.strength, s) }), () => store.upsert("strength", s)),
    saveCardio: (c) => run((d) => ({ ...d, cardio: upsertIn(d.cardio, c) }), () => store.upsert("cardio", c)),
    saveBody: (b) => run((d) => ({ ...d, body: upsertIn(d.body, b) }), () => store.upsert("body", b)),
    remove: (c, id) =>
      run(
        (d) => ({ ...d, [c]: (d[c] as { id: string }[]).filter((r) => r.id !== id) }) as AppData,
        () => store.remove(c, id),
      ),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useData(): DataApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData outside DataProvider");
  return v;
}

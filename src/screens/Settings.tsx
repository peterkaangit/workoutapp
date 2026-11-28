import { useState } from "react";
import { useData } from "../data/DataContext";
import { supabase, isDemoMode } from "../lib/supabase";
import { maxHr } from "../training/conditioning";
import type { Profile } from "../data/types";
import { IconBack } from "../components/Icons";

export function Settings({ back, email }: { back: () => void; email: string | null }) {
  const { data, saveProfile } = useData();
  const [p, setP] = useState<Profile>(data.profile);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => { setP({ ...p, [k]: v }); setSaved(false); };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rebuild-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="row">
          <button className="btn ghost sm" onClick={back} aria-label="Back"><IconBack /></button>
          <h1>Settings</h1>
        </div>
      </div>

      <section className="card stack">
        <label className="field">Name<input type="text" value={p.displayName} onChange={(e) => set("displayName", e.target.value)} /></label>
        <div className="grid-2">
          <label className="field">Birth year<input type="number" inputMode="numeric" value={p.birthYear} onChange={(e) => set("birthYear", Number(e.target.value))} /></label>
          <label className="field">Starting weight (kg)<input type="number" inputMode="decimal" value={p.startingBodyWeightKg} onChange={(e) => set("startingBodyWeightKg", Number(e.target.value))} /></label>
        </div>
        <label className="field">
          Strength days per week
          <div className="segmented">
            {([2, 3] as const).map((n) => <button key={n} className={p.strengthDaysPerWeek === n ? "on" : ""} onClick={() => set("strengthDaysPerWeek", n)}>{n} days</button>)}
          </div>
        </label>
        <label className="field">
          Conditioning sessions per week
          <div className="segmented">
            {([1, 2] as const).map((n) => <button key={n} className={p.conditioningPerWeek === n ? "on" : ""} onClick={() => set("conditioningPerWeek", n)}>{n}</button>)}
          </div>
        </label>
        <label className="field">
          Max heart rate (leave empty to estimate: {maxHr({ ...p, maxHrOverride: undefined })} bpm)
          <input type="number" inputMode="numeric" placeholder="estimate" value={p.maxHrOverride ?? ""} onChange={(e) => set("maxHrOverride", e.target.value ? Number(e.target.value) : undefined)} />
        </label>
        <button className="btn primary block" onClick={async () => { await saveProfile(p); setSaved(true); }}>Save settings</button>
        {saved && <p className="small" style={{ color: "var(--good)", textAlign: "center" }}>Saved</p>}
        <p className="xs faint">Switching between 2 and 3 days changes which session (A/B/C) comes next. Your history stays.</p>
      </section>

      <section className="card stack">
        <h3>Account</h3>
        {isDemoMode ? (
          <div className="banner info">
            Demo mode: your data is saved in this browser only. Connect Supabase (see docs/SETUP.md) to keep it safely in the cloud and use it on any device.
          </div>
        ) : (
          <>
            <p className="small muted">Signed in as {email}</p>
            <button className="btn block" onClick={() => supabase!.auth.signOut()}>Sign out</button>
          </>
        )}
        <button className="btn ghost block" onClick={exportData}>Download my data (JSON)</button>
      </section>

      <section className="card stack">
        <h3>Add to your iPhone home screen</h3>
        <ol className="small muted" style={{ margin: 0, paddingLeft: 20 }}>
          <li>Open the site in Safari.</li>
          <li>Tap the Share button.</li>
          <li>Choose “Add to Home Screen”.</li>
        </ol>
        <p className="xs faint">It then opens full-screen like a normal app.</p>
      </section>
    </div>
  );
}

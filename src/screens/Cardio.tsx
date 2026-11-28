import { useState } from "react";
import { useData } from "../data/DataContext";
import { newId } from "../data/store";
import type { Modality } from "../data/types";
import {
  MODALITY_LABEL,
  WORKOUT_BY_ID,
  ZONE_LABEL,
  maxHr,
  suggestNext,
  workoutsFor,
  zoneBpm,
} from "../training/conditioning";
import { fmtDay, localDateTimeValue } from "../lib/dates";

const MODALITIES: Modality[] = ["run", "bike", "row", "other"];

function pace(minutes: number, km: number | null, modality: Modality): string | null {
  if (!km || km <= 0) return null;
  if (modality === "row") {
    const per500 = (minutes * 60) / (km * 2);
    return `${Math.floor(per500 / 60)}:${String(Math.round(per500 % 60)).padStart(2, "0")} /500m`;
  }
  if (modality === "bike") return `${(km / (minutes / 60)).toFixed(1)} km/h`;
  const perKm = minutes / km;
  return `${Math.floor(perKm)}:${String(Math.round((perKm % 1) * 60)).padStart(2, "0")} /km`;
}

export function Cardio() {
  const { data, saveCardio, remove } = useData();
  const [modality, setModality] = useState<Modality>("run");
  const suggestion = modality !== "other" ? suggestNext(modality, data.cardio) : null;
  const [workoutId, setWorkoutId] = useState<string>(suggestion?.workout.id ?? "");
  const [when, setWhen] = useState(localDateTimeValue());
  const [duration, setDuration] = useState("");
  const [distance, setDistance] = useState("");
  const [avgHr, setAvgHr] = useState("");
  const [maxHrVal, setMaxHrVal] = useState("");
  const [effort, setEffort] = useState<number | null>(null);
  const [asPlanned, setAsPlanned] = useState(true);
  const [notes, setNotes] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const pick = (m: Modality) => {
    setModality(m);
    setWorkoutId(m !== "other" ? suggestNext(m, data.cardio).workout.id : "");
    setSavedMsg(null);
  };

  const workout = workoutId ? WORKOUT_BY_ID[workoutId] : null;
  const zone = workout ? zoneBpm(data.profile, workout.zone) : null;
  const z2 = zoneBpm(data.profile, "z2")!;
  const past = [...data.cardio].sort((a, b) => b.performedAt.localeCompare(a.performedAt));

  const save = async () => {
    const mins = Number(duration || workout?.minutes || 0);
    if (!mins) return;
    await saveCardio({
      id: newId(),
      performedAt: new Date(when).toISOString(),
      modality,
      workoutId: workout?.id ?? null,
      durationMin: mins,
      distanceKm: distance ? Number(distance) : null,
      avgHr: avgHr ? Number(avgHr) : null,
      maxHr: maxHrVal ? Number(maxHrVal) : null,
      effort,
      completedAsPlanned: asPlanned,
      notes,
    });
    setDuration("");
    setDistance("");
    setAvgHr("");
    setMaxHrVal("");
    setEffort(null);
    setNotes("");
    setAsPlanned(true);
    setSavedMsg("Saved. Nice work.");
    if (modality !== "other") setWorkoutId(suggestNext(modality, data.cardio).workout.id);
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Conditioning</p>
          <h1>Log a session</h1>
        </div>
      </div>

      <div className="segmented">
        {MODALITIES.map((m) => (
          <button key={m} className={modality === m ? "on" : ""} onClick={() => pick(m)}>
            {MODALITY_LABEL[m]}
          </button>
        ))}
      </div>

      {modality !== "other" && (
        <section className="card accent-cardio stack">
          <label className="field">
            Workout
            <select value={workoutId} onChange={(e) => setWorkoutId(e.target.value)}>
              {workoutsFor(modality).map((w) => (
                <option key={w.id} value={w.id}>
                  L{w.level} · {w.name} ({w.minutes} min){w.id === suggestion?.workout.id ? " ★" : ""}
                </option>
              ))}
            </select>
          </label>
          {suggestion && workoutId === suggestion.workout.id && <p className="xs muted">★ Suggested: {suggestion.reason}</p>}
          {workout && (
            <>
              <ol className="small" style={{ margin: 0, paddingLeft: 20 }}>
                {workout.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <p className="xs" style={{ color: "var(--cardio)" }}>
                {ZONE_LABEL[workout.zone]}
                {zone ? ` · ${zone[0]}–${zone[1]} bpm` : ` · easy parts ${z2[0]}–${z2[1]} bpm`}
              </p>
            </>
          )}
        </section>
      )}

      <section className="card stack">
        <div className="grid-2">
          <label className="field">
            Duration (min)
            <input type="number" inputMode="decimal" placeholder={workout ? String(workout.minutes) : "30"} value={duration} onChange={(e) => setDuration(e.target.value)} />
          </label>
          <label className="field">
            Distance (km)
            <input type="number" inputMode="decimal" step="0.01" placeholder="optional" value={distance} onChange={(e) => setDistance(e.target.value)} />
          </label>
          <label className="field">
            Avg heart rate
            <input type="number" inputMode="numeric" placeholder="optional" value={avgHr} onChange={(e) => setAvgHr(e.target.value)} />
          </label>
          <label className="field">
            Max heart rate
            <input type="number" inputMode="numeric" placeholder="optional" value={maxHrVal} onChange={(e) => setMaxHrVal(e.target.value)} />
          </label>
        </div>
        <label className="field">
          When
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <label className="field">
          How hard did it feel? (1–10)
          <div className="grid-3" style={{ gridTemplateColumns: "repeat(10, 1fr)", gap: 4 }}>
            {Array.from({ length: 10 }, (_, n) => n + 1).map((n) => (
              <button key={n} className={`chip ${effort === n ? "on" : ""}`} style={{ justifyContent: "center", padding: "8px 0", cursor: "pointer" }} onClick={() => setEffort(n)}>
                {n}
              </button>
            ))}
          </div>
        </label>
        {modality !== "other" && (
          <label className="row small" style={{ gap: 10 }}>
            <input type="checkbox" checked={asPlanned} onChange={(e) => setAsPlanned(e.target.checked)} style={{ width: 22, height: 22 }} />
            Completed as planned
          </label>
        )}
        <label className="field">
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Route, how the legs felt, machine settings…" />
        </label>
        {distance && (duration || workout) && (
          <p className="small muted">
            Pace: <span className="mono">{pace(Number(duration || workout?.minutes), Number(distance), modality)}</span>
          </p>
        )}
        <button className="btn primary block" onClick={save} disabled={!duration && !workout}>
          Save session
        </button>
        {savedMsg && <p className="small" style={{ color: "var(--good)", textAlign: "center" }}>{savedMsg}</p>}
        <p className="xs faint">Estimated max HR {maxHr(data.profile)} bpm (change it in Settings if you know yours).</p>
      </section>

      {past.length > 0 && (
        <section className="card">
          <p className="eyebrow">History</p>
          <div className="list">
            {past.map((c) => (
              <div key={c.id} className="list-item">
                <div>
                  <p className="small" style={{ fontWeight: 600 }}>
                    {MODALITY_LABEL[c.modality]}
                    {c.workoutId && WORKOUT_BY_ID[c.workoutId] ? ` · ${WORKOUT_BY_ID[c.workoutId].name}` : ""}
                  </p>
                  <p className="xs muted mono">
                    {[
                      `${Math.round(c.durationMin)} min`,
                      c.distanceKm ? `${c.distanceKm} km` : null,
                      pace(c.durationMin, c.distanceKm, c.modality),
                      c.avgHr ? `♥ ${c.avgHr}` : null,
                      c.effort ? `RPE ${c.effort}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="row">
                  <span className="xs faint">{fmtDay(c.performedAt)}</span>
                  <button
                    className="btn ghost sm danger"
                    aria-label="Delete"
                    onClick={() => {
                      if (window.confirm("Delete this session?")) remove("cardio", c.id);
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

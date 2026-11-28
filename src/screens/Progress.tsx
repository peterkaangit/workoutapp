import { useMemo, useState } from "react";
import { useData } from "../data/DataContext";
import { BarChart, LineChart } from "../components/Charts";
import { startOfWeek } from "../lib/dates";
import { EXERCISE_BY_ID } from "../training/exercises";
import { estimate1RM } from "../training/strength";
import type { Modality } from "../data/types";
import { MODALITY_LABEL } from "../training/conditioning";

export function Progress() {
  const { data } = useData();

  // Sessions per week for the last 8 weeks
  const weeks = useMemo(() => {
    const out: { label: string; strength: number; cardio: number }[] = [];
    const thisWeek = startOfWeek().getTime();
    for (let i = 7; i >= 0; i--) {
      const s = thisWeek - i * 7 * 86_400_000;
      const e = s + 7 * 86_400_000;
      const inW = (iso: string) => { const t = Date.parse(iso); return t >= s && t < e; };
      out.push({
        label: new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "numeric" }),
        strength: data.strength.filter((x) => inW(x.performedAt)).length,
        cardio: data.cardio.filter((x) => inW(x.performedAt)).length,
      });
    }
    return out;
  }, [data]);

  // Exercises you've logged, most frequent first
  const logged = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of data.strength) for (const e of s.exercises) if (e.sets.some((x) => x.done && x.weightKg)) counts.set(e.exerciseId, (counts.get(e.exerciseId) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [data]);
  const [exerciseId, setExerciseId] = useState<string>("");
  const selected = exerciseId || logged[0] || "";

  const strengthPts = useMemo(() => {
    return data.strength
      .flatMap((s) => s.exercises.filter((e) => e.exerciseId === selected).map((e) => ({ s, e })))
      .map(({ s, e }) => {
        const done = e.sets.filter((x) => x.done && x.weightKg && x.reps);
        if (done.length === 0) return null;
        return { x: Date.parse(s.performedAt), y: Math.round(Math.max(...done.map((x) => estimate1RM(x.weightKg!, x.reps!))) * 10) / 10 };
      })
      .filter((p): p is { x: number; y: number } => p !== null)
      .sort((a, b) => a.x - b.x);
  }, [data, selected]);

  const [mod, setMod] = useState<Modality>("run");
  const cardio = data.cardio.filter((c) => c.modality === mod).sort((a, b) => a.performedAt.localeCompare(b.performedAt));
  // Aerobic efficiency: metres covered per heartbeat. Higher = fitter.
  const efficiency = cardio
    .filter((c) => c.distanceKm && c.avgHr)
    .map((c) => ({ x: Date.parse(c.performedAt), y: Math.round(((c.distanceKm! * 1000) / (c.durationMin * c.avgHr!)) * 100) / 100 }));
  const hrPts = cardio.filter((c) => c.avgHr).map((c) => ({ x: Date.parse(c.performedAt), y: c.avgHr! }));
  const totalMin = cardio.reduce((a, c) => a + c.durationMin, 0);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Progress</p>
          <h1>How it's going</h1>
        </div>
      </div>

      <section className="card stack">
        <div className="row between">
          <h3>Consistency</h3>
          <div className="row xs muted">
            <span className="row" style={{ gap: 4 }}><i style={{ width: 8, height: 8, borderRadius: 2, background: "var(--strength)", display: "inline-block" }} />Strength</span>
            <span className="row" style={{ gap: 4 }}><i style={{ width: 8, height: 8, borderRadius: 2, background: "var(--cardio)", display: "inline-block" }} />Cardio</span>
          </div>
        </div>
        <BarChart bars={weeks.map((w) => ({ label: w.label, values: [{ v: w.strength, color: "var(--strength)" }, { v: w.cardio, color: "var(--cardio)" }] }))} />
        <p className="xs muted">Sessions per week, last 8 weeks. Steady beats heroic.</p>
      </section>

      <section className="card stack">
        <h3>Strength</h3>
        {logged.length === 0 ? (
          <p className="small faint">Log a strength session to see your lifts here.</p>
        ) : (
          <>
            <select value={selected} onChange={(e) => setExerciseId(e.target.value)}>
              {logged.map((id) => <option key={id} value={id}>{EXERCISE_BY_ID[id]?.name ?? id}</option>)}
            </select>
            <LineChart points={strengthPts} color="var(--strength)" unit=" kg" />
            <p className="xs muted">Estimated 1-rep max from your best set each session. It's an estimate for tracking trends, not a target to test.</p>
          </>
        )}
      </section>

      <section className="card stack">
        <h3>Conditioning</h3>
        <div className="segmented">
          {(["run", "bike", "row"] as Modality[]).map((m) => (
            <button key={m} className={mod === m ? "on" : ""} onClick={() => setMod(m)}>{MODALITY_LABEL[m]}</button>
          ))}
        </div>
        <div className="grid-2">
          <div className="stat"><span className="value">{cardio.length}</span><span className="label">Sessions</span></div>
          <div className="stat"><span className="value">{Math.round(totalMin)}</span><span className="label">Total minutes</span></div>
        </div>
        <p className="small" style={{ fontWeight: 600 }}>Average heart rate</p>
        <LineChart points={hrPts} color="var(--cardio)" unit=" bpm" invertGood />
        {mod !== "bike" && (
          <>
            <p className="small" style={{ fontWeight: 600 }}>Metres per heartbeat</p>
            <LineChart points={efficiency} color="var(--good)" />
            <p className="xs muted">Needs distance and average HR. If this goes up, your heart is doing the same work more efficiently.</p>
          </>
        )}
      </section>
    </div>
  );
}

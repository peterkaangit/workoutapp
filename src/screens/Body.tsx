import { useState } from "react";
import { useData } from "../data/DataContext";
import { newId } from "../data/store";
import { todayISO, fmtDay } from "../lib/dates";
import { LineChart } from "../components/Charts";

export function Body() {
  const { data, saveBody, remove } = useData();
  const [date, setDate] = useState(todayISO());
  const [weight, setWeight] = useState("");
  const [rhr, setRhr] = useState("");
  const [notes, setNotes] = useState("");
  const entries = [...data.body].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn));
  const weightPts = entries.filter((e) => e.weightKg != null).map((e) => ({ x: Date.parse(e.measuredOn), y: e.weightKg! }));
  const rhrPts = entries.filter((e) => e.restingHr != null).map((e) => ({ x: Date.parse(e.measuredOn), y: e.restingHr! }));

  const save = async () => {
    if (!weight && !rhr) return;
    await saveBody({ id: newId(), measuredOn: date, weightKg: weight ? Number(weight) : null, restingHr: rhr ? Number(rhr) : null, notes });
    setWeight("");
    setRhr("");
    setNotes("");
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Body</p>
          <h1>Weigh-in</h1>
        </div>
      </div>

      <section className="card accent-body stack">
        <div className="grid-2">
          <label className="field">
            Weight (kg)
            <input type="number" inputMode="decimal" step="0.1" placeholder="—" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
          <label className="field">
            Resting HR
            <input type="number" inputMode="numeric" placeholder="optional" value={rhr} onChange={(e) => setRhr(e.target.value)} />
          </label>
        </div>
        <label className="field">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          Notes
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. morning, before breakfast" />
        </label>
        <button className="btn primary block" disabled={!weight && !rhr} onClick={save}>Save</button>
        <p className="xs faint">For comparable numbers, weigh in the morning before eating. Resting HR: measure right after waking up.</p>
      </section>

      <section className="card stack">
        <h3>Weight</h3>
        <LineChart points={weightPts} color="var(--body)" unit=" kg" />
      </section>
      <section className="card stack">
        <h3>Resting heart rate</h3>
        <p className="xs muted">Going down over the months is a sign your fitness is improving.</p>
        <LineChart points={rhrPts} color="var(--cardio)" unit=" bpm" invertGood />
      </section>

      {entries.length > 0 && (
        <section className="card">
          <p className="eyebrow">History</p>
          <div className="list">
            {[...entries].reverse().map((e) => (
              <div className="list-item" key={e.id}>
                <div>
                  <p className="small mono">
                    {e.weightKg != null ? `${e.weightKg} kg` : ""}
                    {e.weightKg != null && e.restingHr != null ? " · " : ""}
                    {e.restingHr != null ? `♥ ${e.restingHr} bpm` : ""}
                  </p>
                  {e.notes && <p className="xs muted">{e.notes}</p>}
                </div>
                <div className="row">
                  <span className="xs faint">{fmtDay(e.measuredOn)}</span>
                  <button className="btn ghost sm danger" aria-label="Delete" onClick={() => { if (window.confirm("Delete this entry?")) remove("body", e.id); }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

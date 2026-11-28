import { useData } from "../data/DataContext";
import { previewNextSession, daysSinceLastStrength, latestBodyWeight } from "../training/strength";
import { suggestNext, MODALITY_LABEL } from "../training/conditioning";
import { isThisWeek, fmtDay } from "../lib/dates";
import { IconGear } from "../components/Icons";
import type { Tab } from "../App";

export function Today({ go }: { go: (t: Tab) => void }) {
  const { data } = useData();
  const { profile } = data;
  const strengthThisWeek = data.strength.filter((s) => isThisWeek(s.performedAt)).length;
  const cardioThisWeek = data.cardio.filter((s) => isThisWeek(s.performedAt)).length;
  const next = previewNextSession(data);
  const gap = daysSinceLastStrength(data);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const strengthDone = strengthThisWeek >= profile.strengthDaysPerWeek;

  const recent = [
    ...data.strength.map((s) => ({ when: s.performedAt, kind: "strength" as const, title: `Strength · Session ${s.sessionKey}`, sub: `${s.exercises.length} exercises${s.effort ? ` · effort ${s.effort}/10` : ""}` })),
    ...data.cardio.map((c) => ({ when: c.performedAt, kind: "cardio" as const, title: `${MODALITY_LABEL[c.modality]} · ${Math.round(c.durationMin)} min`, sub: [c.distanceKm ? `${c.distanceKm} km` : null, c.avgHr ? `avg ${c.avgHr} bpm` : null].filter(Boolean).join(" · ") || "Logged" })),
  ]
    .sort((a, b) => b.when.localeCompare(a.when))
    .slice(0, 4);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>{greet}, {profile.displayName}</h1>
        </div>
        <button className="btn ghost sm" aria-label="Settings" onClick={() => go("settings")} style={{ width: 44 }}>
          <span style={{ width: 22, height: 22, display: "inline-flex" }}><IconGear /></span>
        </button>
      </div>

      <section className="card">
        <p className="eyebrow">This week</p>
        <div className="grid-2" style={{ marginTop: 10 }}>
          <div className="stat">
            <span className="value">{strengthThisWeek}<span className="faint" style={{ fontSize: 18 }}>/{profile.strengthDaysPerWeek}</span></span>
            <span className="label">Strength sessions</span>
            <div className="progress-bar"><span style={{ width: `${Math.min(100, (strengthThisWeek / profile.strengthDaysPerWeek) * 100)}%`, background: "var(--strength)" }} /></div>
          </div>
          <div className="stat">
            <span className="value">{cardioThisWeek}<span className="faint" style={{ fontSize: 18 }}>/{profile.conditioningPerWeek}</span></span>
            <span className="label">Conditioning</span>
            <div className="progress-bar"><span style={{ width: `${Math.min(100, (cardioThisWeek / profile.conditioningPerWeek) * 100)}%`, background: "var(--cardio)" }} /></div>
          </div>
        </div>
        {strengthDone && <p className="small muted" style={{ marginTop: 12 }}>Strength target hit. Rest is where you get stronger.</p>}
      </section>

      <section className="card accent-strength stack">
        <div className="row between">
          <p className="eyebrow">Next strength session</p>
          <span className="chip">Block {next.position.blockIndex + 1} · Week {next.position.weekInBlock + 1}</span>
        </div>
        <div>
          <h2>Session {next.position.sessionKey} · {next.scheme.label}</h2>
          <p className="small muted">{next.scheme.note}</p>
        </div>
        <ul className="small" style={{ margin: 0, paddingLeft: 18, color: "var(--text-muted)" }}>
          {next.names.map((n) => <li key={n}>{n}</li>)}
        </ul>
        {gap != null && gap >= 14 && (
          <div className="banner">It's been {gap} days. The next session will be an easy day to ease you back in.</div>
        )}
        <button className="btn primary block" onClick={() => go("lift")}>Start session</button>
      </section>

      <section className="stack">
        <p className="eyebrow">Conditioning</p>
        <div className="grid-3">
          {(["run", "bike", "row"] as const).map((m) => {
            const s = suggestNext(m, data.cardio);
            return (
              <button key={m} className="card tight" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => go("cardio")}>
                <p className="xs muted">{MODALITY_LABEL[m]}</p>
                <p className="small" style={{ fontWeight: 650 }}>{s.workout.name}</p>
                <p className="xs faint">{s.workout.minutes} min</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card accent-body row between">
        <div>
          <p className="eyebrow">Body weight</p>
          <p className="stat"><span className="value">{latestBodyWeight(data)} <span className="small muted">kg</span></span></p>
          {data.body.length === 0 && <p className="xs faint">Using the starting weight from settings</p>}
        </div>
        <button className="btn" onClick={() => go("body")}>Weigh in</button>
      </section>

      {recent.length > 0 && (
        <section className="card">
          <p className="eyebrow">Recent</p>
          <div className="list">
            {recent.map((r, i) => (
              <div className="list-item" key={i}>
                <div>
                  <p className="small" style={{ fontWeight: 600 }}>{r.title}</p>
                  <p className="xs muted">{r.sub}</p>
                </div>
                <span className="xs faint">{fmtDay(r.when)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.strength.length === 0 && (
        <p className="xs faint" style={{ textAlign: "center" }}>
          The first two weeks are deliberately light. Trust the process.
        </p>
      )}
    </div>
  );
}

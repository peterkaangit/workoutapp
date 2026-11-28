import { useEffect, useState } from "react";
import { useData } from "../data/DataContext";
import { newId } from "../data/store";
import type { CheckIn, Feel, LoggedExercise, StrengthSession } from "../data/types";
import {
  buildSessionPlan,
  currentPosition,
  planExercise,
  weekScheme,
  type PlannedExercise,
  type Suggestion,
} from "../training/strength";
import { EXERCISE_BY_ID, exercisesForPattern, type Pattern, type Role } from "../training/exercises";
import { fmtDay } from "../lib/dates";
import { IconCheck, IconSwap } from "../components/Icons";

// A session in progress is saved on the phone after every tap, so closing
// the app between sets never loses anything.
const DRAFT_KEY = "rebuild:strength-draft:v1";

interface DraftExercise {
  exerciseId: string;
  pattern: Pattern;
  role: Role;
  sets: number;
  reps: [number, number];
  rir: number;
  suggestion: Suggestion;
  feel?: Feel;
  logged: { weight: string; reps: string; done: boolean }[];
}

interface Draft {
  startedAt: string;
  checkIn: CheckIn;
  easyDay: boolean;
  blockIndex: number;
  weekInBlock: number;
  sessionKey: string;
  exercises: DraftExercise[];
  lastSetAt: number | null;
}

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}
function storeDraft(d: Draft | null) {
  try {
    if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

function toDraftExercise(p: PlannedExercise): DraftExercise {
  const w = p.suggestion.weightKg;
  return {
    exerciseId: p.exercise.id,
    pattern: p.pattern,
    role: p.role,
    sets: p.sets,
    reps: p.reps,
    rir: p.rir,
    suggestion: p.suggestion,
    logged: Array.from({ length: p.sets }, () => ({ weight: w != null ? String(w) : "", reps: "", done: false })),
  };
}

const FEELS: { v: Feel; label: string }[] = [
  { v: "easy", label: "Easy" },
  { v: "good", label: "Good" },
  { v: "hard", label: "Hard" },
  { v: "pain", label: "Hurt" },
];

export function Lift() {
  const { data, saveStrength, remove } = useData();
  const [draft, setDraftState] = useState<Draft | null>(loadDraft);
  const [checkIn, setCheckIn] = useState<CheckIn>("fresh");
  const [swapFor, setSwapFor] = useState<number | null>(null);
  const [effort, setEffort] = useState<number | null>(null);
  const [protein, setProtein] = useState(true);
  const [notes, setNotes] = useState("");
  const [now, setNow] = useState(Date.now());

  const setDraft = (d: Draft | null) => {
    setDraftState(d);
    storeDraft(d);
  };

  useEffect(() => {
    if (!draft?.lastSetAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [draft?.lastSetAt]);

  // ------------------------------------------------------------------ overview
  if (!draft) {
    const pos = currentPosition(data.strength.length, data.profile.strengthDaysPerWeek);
    const scheme = weekScheme(pos.blockIndex, pos.weekInBlock);
    const preview = buildSessionPlan(data, checkIn);
    const past = [...data.strength].sort((a, b) => b.performedAt.localeCompare(a.performedAt));

    return (
      <div className="stack-lg">
        <div className="page-head">
          <div>
            <p className="eyebrow">Block {pos.blockIndex + 1} · Week {pos.weekInBlock + 1} of 4</p>
            <h1>Session {pos.sessionKey}</h1>
          </div>
          <span className="chip">{scheme.label}</span>
        </div>
        <p className="muted small">{scheme.note}</p>

        <section className="card stack">
          <h3>How do you feel today?</h3>
          <div className="segmented">
            {(["fresh", "sore", "achy"] as CheckIn[]).map((c) => (
              <button key={c} className={checkIn === c ? "on" : ""} onClick={() => setCheckIn(c)}>
                {c === "fresh" ? "Fresh" : c === "sore" ? "A bit sore" : "Achy joint"}
              </button>
            ))}
          </div>
          {preview.easyDay && (
            <div className="banner">
              Easy day: one set fewer per exercise and about 10% lighter. Showing up still counts.
            </div>
          )}
          {checkIn === "sore" && !preview.easyDay && (
            <p className="small muted">Normal muscle soreness is fine. Warm up well and stick to the suggested weights.</p>
          )}
        </section>

        <section className="stack">
          {preview.exercises.map((p) => (
            <div key={p.slotIndex} className="card tight row between">
              <div>
                <p style={{ fontWeight: 600 }}>{p.exercise.name}</p>
                <p className="xs muted">
                  {p.sets} × {p.reps[0]}–{p.reps[1]}
                  {p.exercise.measure === "seconds" ? " s" : ""} · leave {p.rir} in the tank
                </p>
              </div>
              <span className="mono small">
                {p.suggestion.weightKg != null ? `${p.suggestion.weightKg} kg${p.exercise.perHand ? " ea" : ""}` : "—"}
              </span>
            </div>
          ))}
        </section>

        <button
          className="btn primary block"
          onClick={() =>
            setDraft({
              startedAt: new Date().toISOString(),
              checkIn,
              easyDay: preview.easyDay,
              blockIndex: preview.position.blockIndex,
              weekInBlock: preview.position.weekInBlock,
              sessionKey: preview.position.sessionKey,
              exercises: preview.exercises.map(toDraftExercise),
              lastSetAt: null,
            })
          }
        >
          Start session
        </button>
        <p className="xs faint" style={{ textAlign: "center" }}>
          Warm up 5–10 min first (bike or rower), plus 1–2 light sets of the first exercise.
        </p>

        {past.length > 0 && (
          <section className="card">
            <p className="eyebrow">History</p>
            <div className="list">
              {past.map((s) => (
                <PastSession key={s.id} s={s} onDelete={() => remove("strength", s.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------ in session
  const scheme = weekScheme(draft.blockIndex, draft.weekInBlock);
  const update = (i: number, fn: (e: DraftExercise) => DraftExercise, setTimer = false) => {
    const exercises = draft.exercises.map((e, j) => (j === i ? fn(e) : e));
    if (setTimer) setNow(Date.now());
    setDraft({ ...draft, exercises, lastSetAt: setTimer ? Date.now() : draft.lastSetAt });
  };
  const totalSets = draft.exercises.reduce((a, e) => a + e.logged.length, 0);
  const doneSets = draft.exercises.reduce((a, e) => a + e.logged.filter((l) => l.done).length, 0);
  const restSec = draft.lastSetAt ? Math.max(0, Math.floor((now - draft.lastSetAt) / 1000)) : null;

  const finish = async () => {
    const exercises: LoggedExercise[] = draft.exercises
      .filter((e) => e.logged.some((l) => l.done))
      .map((e) => ({
        exerciseId: e.exerciseId,
        targetSets: e.sets,
        targetReps: e.reps,
        targetRir: e.rir,
        feel: e.feel,
        sets: e.logged.map((l) => ({
          weightKg: l.weight === "" ? null : Number(l.weight),
          reps: l.reps === "" ? null : Number(l.reps),
          done: l.done,
        })),
      }));
    const session: StrengthSession = {
      id: newId(),
      performedAt: draft.startedAt,
      blockIndex: draft.blockIndex,
      weekInBlock: draft.weekInBlock,
      sessionKey: draft.sessionKey,
      checkIn: draft.checkIn,
      effort,
      protein,
      notes,
      exercises,
    };
    await saveStrength(session);
    setDraft(null);
    setEffort(null);
    setNotes("");
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">
            Block {draft.blockIndex + 1} · Week {draft.weekInBlock + 1} · {scheme.label}
          </p>
          <h1>Session {draft.sessionKey}</h1>
        </div>
        <span className="chip mono">
          {doneSets}/{totalSets} sets
        </span>
      </div>
      {draft.easyDay && <div className="banner">Easy day. Keep every set smooth.</div>}

      {draft.exercises.map((e, i) => {
        const ex = EXERCISE_BY_ID[e.exerciseId];
        const allDone = e.logged.every((l) => l.done);
        const isSec = ex.measure === "seconds";
        return (
          <section key={i} className={`card stack exercise-card ${allDone ? "done" : ""}`}>
            <div className="row between" style={{ alignItems: "flex-start" }}>
              <div>
                <h3>{ex.name}</h3>
                <p className="small muted">
                  {e.sets} × {e.reps[0]}–{e.reps[1]}
                  {isSec ? " s" : " reps"} · leave {e.rir} in the tank
                </p>
              </div>
              <button className="btn ghost sm" onClick={() => setSwapFor(i)} aria-label="Swap exercise">
                <IconSwap /> Swap
              </button>
            </div>
            <p className="xs faint">{ex.cue}</p>
            <p className="xs" style={{ color: "var(--strength)" }}>
              {e.suggestion.weightKg != null ? `${e.suggestion.weightKg} kg${ex.perHand ? " each hand" : ""} · ` : ""}
              {e.suggestion.reason}
            </p>

            <div className="set-head">
              <span>Set</span>
              <span>kg{ex.perHand ? " / hand" : ""}</span>
              <span>{isSec ? "Seconds" : "Reps"}</span>
              <span />
            </div>
            {e.logged.map((l, k) => (
              <div className="set-row" key={k}>
                <span className="idx">{k + 1}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  placeholder="—"
                  value={l.weight}
                  onChange={(ev) =>
                    update(i, (x) => ({
                      ...x,
                      // Changing a weight also updates the later sets you haven't done yet.
                      logged: x.logged.map((y, m) =>
                        m === k || (m > k && !y.done && y.weight === l.weight) ? { ...y, weight: ev.target.value } : y,
                      ),
                    }))
                  }
                />
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder={String(e.reps[0])}
                  value={l.reps}
                  onChange={(ev) =>
                    update(i, (x) => ({ ...x, logged: x.logged.map((y, m) => (m === k ? { ...y, reps: ev.target.value } : y)) }))
                  }
                />
                <button
                  className={`tick ${l.done ? "done" : ""}`}
                  aria-label={l.done ? "Mark set not done" : "Mark set done"}
                  onClick={() =>
                    update(
                      i,
                      (x) => ({
                        ...x,
                        logged: x.logged.map((y, m) => {
                          if (m !== k) return y;
                          const done = !y.done;
                          return { ...y, done, reps: done && y.reps === "" ? String(e.reps[0]) : y.reps };
                        }),
                      }),
                      !l.done,
                    )
                  }
                >
                  {l.done ? <IconCheck /> : null}
                </button>
              </div>
            ))}
            <div className="row between">
              <button
                className="btn ghost sm"
                onClick={() =>
                  update(i, (x) => ({
                    ...x,
                    logged: [...x.logged, { weight: x.logged[x.logged.length - 1]?.weight ?? "", reps: "", done: false }],
                  }))
                }
              >
                + Set
              </button>
              <div className="row" role="group" aria-label="How did it feel">
                {FEELS.map((f) => (
                  <button
                    key={f.v}
                    className={`chip ${e.feel === f.v ? "on" : ""}`}
                    style={{ cursor: "pointer", ...(f.v === "pain" && e.feel === "pain" ? { background: "var(--danger)" } : {}) }}
                    onClick={() => update(i, (x) => ({ ...x, feel: x.feel === f.v ? undefined : f.v }))}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        );
      })}

      <section className="card stack">
        <h3>Finish</h3>
        <label className="field">
          How hard was the whole session? (1 = very easy, 10 = max)
          <div className="grid-3" style={{ gridTemplateColumns: "repeat(10, 1fr)", gap: 4 }}>
            {Array.from({ length: 10 }, (_, n) => n + 1).map((n) => (
              <button
                key={n}
                className={`chip ${effort === n ? "on" : ""}`}
                style={{ justifyContent: "center", padding: "8px 0", cursor: "pointer" }}
                onClick={() => setEffort(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </label>
        {effort != null && effort >= 8 && (
          <p className="small" style={{ color: "var(--warn)" }}>
            That's high for this phase. Next time, stick closer to the suggested weights.
          </p>
        )}
        <label className="row small" style={{ gap: 10 }}>
          <input type="checkbox" checked={protein} onChange={(e) => setProtein(e.target.checked)} style={{ width: 22, height: 22 }} />
          Protein shake after (grab it at the gym bar)
        </label>
        <label className="field">
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything that felt off, PRs, gym was busy…" />
        </label>
        <button className="btn primary block" disabled={doneSets === 0} onClick={finish}>
          Save session
        </button>
        <button
          className="btn ghost block danger"
          onClick={() => {
            if (window.confirm("Discard this session?")) setDraft(null);
          }}
        >
          Discard
        </button>
      </section>

      {restSec != null && restSec < 600 && (
        <div className="rest-timer mono" aria-live="off">
          Rest {Math.floor(restSec / 60)}:{String(restSec % 60).padStart(2, "0")}
        </div>
      )}

      {swapFor != null && (
        <div className="sheet-backdrop" onClick={() => setSwapFor(null)}>
          <div className="sheet stack" onClick={(e) => e.stopPropagation()}>
            <h3>Swap exercise</h3>
            <p className="small muted">Same movement pattern, so the session stays balanced.</p>
            <div className="list">
              {exercisesForPattern(draft.exercises[swapFor].pattern).map((ex) => (
                <button
                  key={ex.id}
                  className="list-item"
                  style={{ background: "none", border: 0, borderBottom: "1px solid var(--border)", textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    const cur = draft.exercises[swapFor];
                    const planned = planExercise(data, swapFor, cur.pattern, cur.role, ex, scheme, draft.easyDay);
                    update(swapFor, () => toDraftExercise(planned));
                    setSwapFor(null);
                  }}
                >
                  <span>{ex.name}</span>
                  <span className="xs faint">{ex.equipment}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PastSession({ s, onDelete }: { s: StrengthSession; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="list-item" style={{ flexDirection: "column", alignItems: "stretch" }}>
      <button className="row between" style={{ background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left" }} onClick={() => setOpen(!open)}>
        <div>
          <p className="small" style={{ fontWeight: 600 }}>
            Session {s.sessionKey} · Block {s.blockIndex + 1} W{s.weekInBlock + 1}
          </p>
          <p className="xs muted">
            {s.exercises.length} exercises{s.effort ? ` · effort ${s.effort}/10` : ""}
            {s.checkIn === "achy" ? " · easy day" : ""}
          </p>
        </div>
        <span className="xs faint">{fmtDay(s.performedAt)}</span>
      </button>
      {open && (
        <div className="stack" style={{ marginTop: 8 }}>
          {s.exercises.map((e, i) => (
            <div key={i} className="xs">
              <span style={{ fontWeight: 600 }}>{EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId}</span>{" "}
              <span className="muted mono">
                {e.sets
                  .filter((x) => x.done)
                  .map((x) => `${x.weightKg ?? "BW"}×${x.reps ?? "?"}`)
                  .join("  ")}
              </span>
              {e.feel && <span className="faint"> · {e.feel}</span>}
            </div>
          ))}
          {s.notes && <p className="xs muted">“{s.notes}”</p>}
          <button
            className="btn ghost sm danger"
            onClick={() => {
              if (window.confirm("Delete this session? This can't be undone.")) onDelete();
            }}
          >
            Delete session
          </button>
        </div>
      )}
    </div>
  );
}

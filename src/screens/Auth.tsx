import { useState } from "react";
import { supabase } from "../lib/supabase";

// Email + password sign-in. (Magic links open Safari instead of the
// home-screen app on iPhone, so a password is simpler here.)
export function Auth() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    const { error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === "up") setMsg("Check your email to confirm your account, then sign in.");
  };

  return (
    <div className="app" style={{ display: "grid", alignContent: "center", minHeight: "100dvh", paddingBottom: 24 }}>
      <form className="stack-lg" onSubmit={submit}>
        <div>
          <p className="eyebrow">Rebuild</p>
          <h1>{mode === "in" ? "Welcome back" : "Create your account"}</h1>
          <p className="muted small">Your training log, synced and private.</p>
        </div>
        <div className="stack">
          <label className="field">Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">Password<input type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        </div>
        <button className="btn primary block" disabled={busy}>{busy ? "…" : mode === "in" ? "Sign in" : "Sign up"}</button>
        {msg && <p className="small" style={{ textAlign: "center" }}>{msg}</p>}
        <button type="button" className="btn ghost block small" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "First time? Create your account" : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}

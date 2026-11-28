import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isDemoMode } from "./lib/supabase";
import { DataProvider, useData } from "./data/DataContext";
import { Today } from "./screens/Today";
import { Lift } from "./screens/Lift";
import { Cardio } from "./screens/Cardio";
import { Body } from "./screens/Body";
import { Progress } from "./screens/Progress";
import { Settings } from "./screens/Settings";
import { Auth } from "./screens/Auth";
import { IconBody, IconCardio, IconChart, IconHome, IconLift } from "./components/Icons";

export type Tab = "today" | "lift" | "cardio" | "progress" | "body" | "settings";
const TABS: { id: Tab; label: string; Icon: () => JSX.Element }[] = [
  { id: "today", label: "Today", Icon: IconHome },
  { id: "lift", label: "Lift", Icon: IconLift },
  { id: "cardio", label: "Cardio", Icon: IconCardio },
  { id: "progress", label: "Progress", Icon: IconChart },
  { id: "body", label: "Body", Icon: IconBody },
];

function readTab(): Tab {
  const h = window.location.hash.replace("#", "") as Tab;
  return ["today", "lift", "cardio", "progress", "body", "settings"].includes(h) ? h : "today";
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(isDemoMode);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!authReady) return <div className="center-screen muted">Loading…</div>;
  if (!isDemoMode && !session) return <Auth />;

  // key: reload all data if a different user signs in
  return (
    <DataProvider key={session?.user.id ?? "demo"}>
      <Shell email={session?.user.email ?? null} />
    </DataProvider>
  );
}

function Shell({ email }: { email: string | null }) {
  const [tab, setTab] = useState<Tab>(readTab);
  const { error, saving } = useData();

  useEffect(() => {
    const onHash = () => setTab(readTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (t: Tab) => {
    window.location.hash = t;
    setTab(t);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <main className="app">
        {isDemoMode && tab === "today" && (
          <div className="banner info" style={{ marginBottom: 16 }}>
            Demo mode · data is stored on this device only.
          </div>
        )}
        {error && <div className="banner danger" style={{ marginBottom: 16 }}>{error}</div>}
        {tab === "today" && <Today go={go} />}
        {tab === "lift" && <Lift />}
        {tab === "cardio" && <Cardio />}
        {tab === "progress" && <Progress />}
        {tab === "body" && <Body />}
        {tab === "settings" && <Settings back={() => go("today")} email={email} />}
        {saving && <p className="xs faint" style={{ textAlign: "center", marginTop: 12 }}>Saving…</p>}
      </main>
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} className={tab === id ? "on" : ""} onClick={() => go(id)} aria-current={tab === id ? "page" : undefined}>
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

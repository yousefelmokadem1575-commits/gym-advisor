import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays, Languages, LayoutDashboard, LogOut, Printer, Salad, Settings,
} from "lucide-react";
import { Any, api, getToken, iso, setToken } from "./lib/api";
import { useApp } from "./lib/ctx";
import { ACCENT } from "./lib/theme";
import { Logo } from "./components/ui";
import Auth from "./components/Auth";
import ChatDrawer from "./components/ChatDrawer";
import Dashboard from "./components/Dashboard";
import ExerciseStudio from "./components/ExerciseStudio";
import MealPlanner from "./components/MealPlanner";
import Onboarding from "./components/Onboarding";
import PrintView from "./components/PrintView";
import RestTimer from "./components/RestTimer";
import WeekCalendar from "./components/WeekCalendar";

type View = "dashboard" | "week" | "meals" | "print" | "settings";

const NAV: { view: View; icon: any; label: string; desc: string; accent: string }[] = [
  { view: "dashboard", icon: LayoutDashboard, label: "dashboard", desc: "navTodayDesc", accent: ACCENT.today },
  { view: "week", icon: CalendarDays, label: "week", desc: "navWeekDesc", accent: ACCENT.week },
  { view: "meals", icon: Salad, label: "meals", desc: "navMealsDesc", accent: ACCENT.meals },
  { view: "print", icon: Printer, label: "print", desc: "navPrintDesc", accent: ACCENT.print },
  { view: "settings", icon: Settings, label: "edit", desc: "navProfileDesc", accent: ACCENT.profile },
];

export default function App() {
  const { t, lang, setLang } = useApp();
  const [authed, setAuthed] = useState(!!getToken());
  const [profile, setProfile] = useState<Any | null | undefined>(undefined);
  const [view, setView] = useState<View>("dashboard");
  const [date, setDate] = useState(iso(new Date()));
  const [today, setToday] = useState<Any | null>(null);
  const [exMap, setExMap] = useState<Record<string, Any>>({});
  const [studio, setStudio] = useState<Any | null>(null);
  const [timer, setTimer] = useState<{ s: number; id: number } | null>(null);
  const [tick, setTick] = useState(0);
  const bump = () => setTick((x) => x + 1);

  useEffect(() => { const h = () => setAuthed(false); window.addEventListener("auth-expired", h); return () => window.removeEventListener("auth-expired", h); }, []);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const loadProfile = useCallback(async () => {
    setLoadErr(null);
    try { await api.me(); setProfile(await api.profile()); }
    catch (e: any) {
      // a rejected token already logs out (401); anything else is a connection problem, not "no profile yet"
      if (getToken()) setLoadErr(String(e?.message || e)); else setProfile(undefined);
    }
  }, []);
  useEffect(() => { if (authed) loadProfile(); }, [authed, loadProfile]);
  useEffect(() => {
    if (!authed || !profile) return;
    api.exercises().then((l) => setExMap(Object.fromEntries(l.map((e) => [e.slug, e]))));
  }, [authed, profile]);
  useEffect(() => { if (authed && profile) api.today(date).then(setToday).catch(() => {}); }, [authed, profile, date, tick]);

  if (!authed) return <Auth onDone={() => { setAuthed(true); setProfile(undefined); }} />;
  if (loadErr) return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-lg font-bold text-white">{t("serverDown")}</p>
        <p className="text-sm text-slate-400">{loadErr}</p>
        <div className="flex justify-center gap-2">
          <button className="btn-primary" onClick={() => { setProfile(undefined); loadProfile(); }}>{t("retry")}</button>
          <button className="btn-ghost" onClick={() => { setToken(null); setAuthed(false); setLoadErr(null); }}>{t("logout")}</button>
        </div>
      </div>
    </div>
  );
  if (profile === undefined) return <div className="grid min-h-screen place-items-center text-slate-400">{t("loading")}</div>;
  if (profile === null || view === "settings")
    return <Onboarding initial={profile} onDone={async () => { await loadProfile(); setView("dashboard"); bump(); }} />;

  const list: Any[] = today?.exercises ?? [];
  const sIdx = studio ? list.findIndex((e) => e.exercise_slug === studio.exercise_slug) : -1;
  const studioNav = sIdx >= 0 ? {
    index: sIdx, total: list.length,
    prev: sIdx > 0 ? () => setStudio(list[sIdx - 1]) : undefined,
    next: sIdx < list.length - 1 ? () => setStudio(list[sIdx + 1]) : undefined,
  } : undefined;

  const active = NAV.find((n) => n.view === view) ?? NAV[0];

  return (
    <div className="min-h-screen" style={{ ["--accent" as any]: active.accent }}>
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[284px] flex-col border-e border-white/10 bg-[#08080a] p-6 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <Logo size={46} />
          <div>
            <p className="text-[15px] font-extrabold leading-tight text-white">{t("app")}</p>
            <p className="text-[11px] text-slate-500">{t("tagline")}</p>
          </div>
        </div>

        <nav className="mt-9 space-y-1.5">
          {NAV.map((n) => {
            const on = view === n.view;
            return (
              <button key={n.view} onClick={() => { setView(n.view); setStudio(null); }}
                className={`group flex w-full items-start gap-3 rounded-[14px] px-3.5 py-3 text-start transition ${on ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"}`}>
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full transition"
                  style={{ background: on ? "#fff" : "rgba(255,255,255,0.06)", color: on ? "#0a0a0b" : "#94a3b8" }}>
                  <n.icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-bold ${on ? "text-white" : "text-slate-300"}`}>{t(n.label)}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{t(n.desc)}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 pt-6">
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="btn-ghost w-full justify-start">
            <Languages size={16} /> {t("language")}
          </button>
          <button onClick={() => { setToken(null); setAuthed(false); }} className="btn-quiet w-full justify-start">
            <LogOut size={16} /> {t("logout")}
          </button>
          <p className="px-2 pt-2 text-[11px] leading-relaxed text-slate-600">{t("disclaimer")}</p>
        </div>
      </aside>

      {/* mobile bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-obsidian/[0.85] px-5 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <Logo size={38} />
          <div>
            <p className="text-sm font-extrabold leading-tight">{t("appShort")}</p>
            <p className="text-[10px] text-slate-500">{t(active.label)}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="btn-quiet"><Languages size={16} /></button>
          <button onClick={() => { setToken(null); setAuthed(false); }} className="btn-quiet"><LogOut size={16} /></button>
        </div>
      </div>

      <main className="lg:ps-[284px]">
        <div className="mx-auto w-full max-w-[1460px] px-5 pb-32 pt-6 lg:px-12 lg:pb-20 lg:pt-11">
          <AnimatePresence mode="wait">
            <motion.div key={studio ? "studio" : view} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              {studio ? (
                <ExerciseStudio
                  item={studio} day={date} onClose={() => setStudio(null)}
                  onRest={(s) => setTimer({ s, id: Date.now() })} onSaved={bump} nav={studioNav}
                  onOpenExercise={(alt) => setStudio({ ...studio, exercise: { ...alt, citation: alt.citation ?? studio.exercise.citation }, exercise_slug: alt.slug, logged_sets: [], last_weight_kg: null })}
                />
              ) : view === "dashboard" && (today
                ? <Dashboard profile={profile} today={today} date={date} refreshKey={tick} onOpen={setStudio} />
                : <p className="text-slate-400">{t("loading")}</p>)}
              {!studio && view === "week" && <WeekCalendar exMap={exMap} selected={date} onSelect={(d) => setDate(d)} onOpen={setStudio} />}
              {!studio && view === "meals" && <MealPlanner date={date} refreshKey={tick} onChange={bump} />}
              {!studio && view === "print" && <PrintView profile={profile} exMap={exMap} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#08080a]/95 px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around">
          {NAV.map((n) => {
            const on = view === n.view && !studio;
            return (
              <button key={n.view} onClick={() => { setView(n.view); setStudio(null); }} aria-label={t(n.label)}
                className={`grid h-11 w-11 place-items-center rounded-full border transition ${on ? "border-white/70 bg-white/[0.08] text-white" : "border-transparent text-slate-500"}`}>
                <n.icon size={19} />
              </button>
            );
          })}
        </div>
      </nav>

      {timer && <RestTimer seconds={timer.s} runId={timer.id} onClose={() => setTimer(null)} />}
      <ChatDrawer date={date} exerciseSlug={studio?.exercise?.slug} />
    </div>
  );
}

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Flame, Play, Target, TrendingUp, Dumbbell, Activity, Compass, CheckCircle2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Any, api } from "../lib/api";
import { useApp } from "../lib/ctx";
import { ACCENT } from "../lib/theme";
import MuscleHeatmap from "./MuscleHeatmap";
import SourceBadge from "./SourceBadge";
import { PageHeader, Panel, Dot } from "./ui";

const MACROS = [
  { labelKey: "calories", valueKey: "kcal", maxKey: "calories", color: "#E8232A", unit: "kcal" },
  { labelKey: "protein", valueKey: "protein", maxKey: "protein_g", color: "#FF7A1A", unit: "g" },
  { labelKey: "carbs", valueKey: "carbs", maxKey: "carbs_g", color: "#FFB020", unit: "g" },
  { labelKey: "fat", valueKey: "fat", maxKey: "fat_g", color: "#CBD5E1", unit: "g" },
];

function Ring({ value, max, label, unit, color }: { value: number; max: number; label: string; unit: string; color: string }) {
  const R = 34, C = 2 * Math.PI * R, pct = Math.min(1, max ? value / max : 0);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <svg width="92" height="92" viewBox="0 0 92 92">
          <circle cx="46" cy="46" r={R} stroke="rgba(255,255,255,0.07)" strokeWidth="8" fill="none" />
          <motion.circle cx="46" cy="46" r={R} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
            strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct) }}
            transform="rotate(-90 46 46)" transition={{ duration: 1.1, ease: "easeOut" }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="text-[15px] font-extrabold text-white">{Math.round(value)}</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-bold" style={{ color }}>{label}</p>
        <p className="text-[10px] text-slate-500">/ {max} {unit}</p>
      </div>
    </div>
  );
}

export default function Dashboard({ profile, today, date, onOpen, refreshKey }: { profile: Any; today: Any; date: string; onOpen: (item: Any) => void; refreshKey: number }) {
  const { t, pick, lang } = useApp();
  const [weights, setWeights] = useState<Any[]>([]);
  const [heat, setHeat] = useState<{ planned: Any; done: Any } | null>(null);
  const [nut, setNut] = useState<Any | null>(null);
  const [w, setW] = useState("");
  useEffect(() => { api.weights().then(setWeights); api.heatmap().then(setHeat); api.nutritionDay(date).then(setNut); }, [date, refreshKey]);
  const m = profile.metrics;
  const doneSets = today.exercises.reduce((a: number, e: Any) => a + e.logged_sets.length, 0);
  const totalSets = today.exercises.reduce((a: number, e: Any) => a + e.sets, 0);
  const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const dayName = today.is_rest ? t("restRecoveryTitle") : t("dayWord").replace("{x}", t(today.type));
  const [dayNo, setDayNo] = useState<number | null>(null);
  useEffect(() => {
    api.week().then((wk) => {
      const i = wk.findIndex((x) => x.date === date);
      if (i >= 0) setDayNo(wk.slice(0, i + 1).filter((x) => x.n_exercises > 0 && x.type !== "rest").length);
    }).catch(() => {});
  }, [date, refreshKey]);
  const longDate = new Date(date + "T12:00:00").toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-7 lg:space-y-9">
      <PageHeader eyebrow={longDate} title={t("yourWorkoutToday")} subtitle={t("todaySub")} />

      {/* hero */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="order-2 p-6 lg:order-1 lg:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip accent-soft border-transparent">{today.is_rest ? t("restColour") : t("todaysWorkout")}</span>
              {!today.is_rest && dayNo != null && <span className="chip text-slate-300">{t("trainingDay")} {dayNo}</span>}
              {!today.is_rest && <span className="chip text-slate-300"><Clock size={12} /> ~{today.est_minutes} {t("minutes")}</span>}
              {!today.is_rest && <span className="chip text-slate-300"><Dumbbell size={12} /> {today.exercises.length} {t("exercisesCount")} · {totalSets} {t("workingSets")}</span>}
            </div>
            <h2 className="heading-display mt-4 text-[32px] leading-tight text-white lg:text-[46px]">{dayName}</h2>
            {today.is_rest ? (
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-300">{t("restRecoveryTips")}</p>
            ) : (
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
                <span className="flex items-center gap-1.5"><Target size={14} className="text-brand" />{today.target_muscles.map((x: string) => t(x)).join(" · ")}</span>
              </p>
            )}
            {!today.is_rest && (
              <>
                <div className="mt-7 max-w-sm">
                  <div className="mb-2 flex items-end justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{t("sets")} {t("done")}</p>
                    <p className="text-lg font-extrabold text-brand">{doneSets}<span className="text-xs text-slate-400">/{totalSets}</span></p>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} />
                  </div>
                </div>
                <button className="btn-primary mt-7" onClick={() => today.exercises[0] && onOpen(today.exercises[0])}>
                  <Play size={16} /> {pct === 100 ? t("sessionDone") : t("startWorkout")}
                </button>
              </>
            )}
          </div>
          <div className="relative order-1 min-h-[220px] lg:order-2 lg:min-h-[340px]">
            <img src={today.is_rest ? "/img/gym/stairs.jpg" : "/img/gym/overview.jpg"} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_40%]" />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/25 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-obsidian/70 to-transparent" />
          </div>
        </div>
      </motion.section>

      {/* exercises + targets */}
      <div className="grid gap-7 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
        <Panel icon={Dumbbell} title={t("todaysExercises")} subtitle={t("todaysExercisesSub")} accent={ACCENT.today} delay={0.05}>
          {today.is_rest ? (
            <p className="rounded-[14px] border border-white/[0.07] bg-[#18181b] p-6 text-sm text-slate-300">{t("restDay")}</p>
          ) : (
            <div className="space-y-2.5">
              {today.exercises.map((e: Any, i: number) => {
                const complete = e.logged_sets.length >= e.sets;
                return (
                  <motion.button key={e.exercise_slug} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.03 }}
                    onClick={() => onOpen(e)}
                    className="group flex w-full items-center gap-4 rounded-[14px] border border-white/[0.07] bg-[#18181b] px-4 py-3.5 text-start transition hover:border-brand/40 hover:bg-white/[0.06]">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${complete ? "bg-brand text-white" : "bg-white/[0.06] text-slate-300"}`}>
                      {complete ? <CheckCircle2 size={17} /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-white">{pick(e.exercise, "name")}</span>
                      <span className="mt-0.5 block truncate text-xs text-slate-400">
                        {pick(e.exercise.machine, "name")} · {e.sets}×{e.reps} · {t("rir")} {e.rir} · {e.rest_sec}s
                      </span>
                    </span>
                    <SourceBadge cit={e.exercise.citation} />
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-slate-300 transition group-hover:bg-brand group-hover:text-white">
                      <ArrowRight size={15} className="rtl:rotate-180" />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel icon={Flame} title={t("target")} subtitle={t("targetSub")} accent={ACCENT.meals} delay={0.1}>
          <div className="grid grid-cols-2 gap-5">
            {MACROS.map((x) => (
              <Ring key={x.labelKey} color={x.color} unit={x.unit}
                value={(nut?.totals as Any)?.[x.valueKey] ?? 0}
                max={(m as Any)[x.maxKey]}
                label={t(x.labelKey)} />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2 rounded-[14px] border border-white/[0.07] bg-[#18181b] px-4 py-3 text-[11px] text-slate-400">
            <span>{t("bmr")} <b className="text-slate-200">{m.bmr}</b></span>
            <Dot color="#334155" />
            <span>{t("tdee")} <b className="text-slate-200">{m.tdee}</b> kcal</span>
            <SourceBadge cit={{ source: "PubMed", year: 1990, url: "https://pubmed.ncbi.nlm.nih.gov/2305711/", title: "Mifflin-St Jeor equation", summary_en: "BMR = 10*kg + 6.25*cm - 5*age + 5 (men) / -161 (women)", summary_ar: "معادلة ميفلين-سانت جيور" }} />
          </div>
          {m.minor && <p className="mt-3 rounded-2xl border border-brand/30 bg-brand/10 p-3 text-xs leading-relaxed text-slate-200">{t("minorNote")}</p>}
        </Panel>
      </div>

      {/* weight + heatmap */}
      <div className="grid gap-7 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
        <Panel icon={TrendingUp} title={t("weightTrend")} subtitle={t("weightTrendSub")} accent={ACCENT.week} delay={0.15}
          action={
            <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!w) return; await api.logWeight(+w); setW(""); setWeights(await api.weights()); }}>
              <input type="number" step="0.1" className="input !w-24 !py-2 text-sm" value={w} onChange={(e) => setW(e.target.value)} placeholder={t("kg")} />
              <button className="btn-ghost !px-3 !py-2 text-xs">{t("logWeight")}</button>
            </form>
          }>
          <div className="h-56">
            <ResponsiveContainer>
              <LineChart data={weights} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#7c8698", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fill: "#7c8698", fontSize: 10 }} width={40} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#12121c", border: "1px solid #2a2a38", borderRadius: 14, fontSize: 12 }} />
                <Line dataKey="weight_kg" stroke="#FF7A1A" strokeWidth={3} dot={{ r: 3, fill: "#FF7A1A" }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel icon={Activity} title={t("heatmap")} subtitle={t("heatmapSub")} accent={ACCENT.profile} delay={0.2}>
          {heat && <MuscleHeatmap data={heat} />}
        </Panel>
      </div>

      {/* guide */}
      <Panel icon={Compass} title={t("guideTitle")} subtitle={t("guideSub")} accent={ACCENT.today} delay={0.25}>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-[14px] border border-white/[0.07] bg-[#18181b] p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/[0.15] text-sm font-extrabold text-brand">{n}</span>
              <p className="mt-3 text-sm font-bold text-white">{t(`guide${n}Title`)}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-400">{t(`guide${n}Text`)}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

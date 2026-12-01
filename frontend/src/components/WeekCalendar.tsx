import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Dumbbell } from "lucide-react";
import { Any, api, iso } from "../lib/api";
import { useApp } from "../lib/ctx";
import { ACCENT, DAY_ACCENT, exPhoto, inkOn } from "../lib/theme";
import { WEEKDAYS } from "../lib/i18n";
import { PageHeader, Panel, Dot } from "./ui";

function mondayOf(d: Date) { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

export default function WeekCalendar({ exMap, selected, onSelect, onOpen }: { exMap: Record<string, Any>; selected: string; onSelect: (d: string) => void; onOpen: (item: Any) => void }) {
  const { t, pick } = useApp();
  const [start, setStart] = useState(mondayOf(new Date()));
  const [days, setDays] = useState<Any[]>([]);
  const [detail, setDetail] = useState<Any | null>(null);
  useEffect(() => { api.week(iso(start)).then(setDays); }, [start]);
  useEffect(() => { api.today(selected).then(setDetail).catch(() => setDetail(null)); }, [selected]);
  const todayIso = iso(new Date());
  const shift = (n: number) => { const d = new Date(start); d.setDate(d.getDate() + n * 7); setStart(d); };

  return (
    <div className="space-y-7 lg:space-y-9" style={{ ["--accent" as any]: ACCENT.week }}>
      <PageHeader eyebrow={`${t("week")} · ${t("weekPlan")}`} title={t("weekPlan")} subtitle={t("weekSub")}
        action={<div className="flex gap-2">
          <button className="btn-ghost !p-2.5" onClick={() => shift(-1)}><ChevronLeft size={17} className="rtl:rotate-180" /></button>
          <button className="btn-ghost !p-2.5" onClick={() => shift(1)}><ChevronRight size={17} className="rtl:rotate-180" /></button>
        </div>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {days.map((d, i) => {
          const isToday = d.date === todayIso, sel = d.date === selected, rest = d.type === "rest", past = d.date < todayIso;
          const color = DAY_ACCENT[d.type] ?? "#64748B";
          return (
            <motion.button key={d.date} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              onClick={() => onSelect(d.date)}
              className={`card relative min-h-[196px] overflow-hidden p-5 text-start transition hover:border-white/25 ${sel ? "ring-2" : ""} ${past && !d.logged_sets && !rest ? "opacity-60" : ""}`}
              style={{ ...(sel ? { borderColor: color, boxShadow: `0 0 0 1px ${color}` } : {}), ["--accent" as any]: color }}>
              <div className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
              <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ background: color }} />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{t(WEEKDAYS[i])}</span>
                {isToday && <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold" style={{ background: color, color: inkOn(color) }}>{t("today")}</span>}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{d.date.slice(5)}</p>
              <p className={`mt-3 text-lg font-extrabold leading-tight ${rest ? "text-slate-500" : "text-white"}`}>{t(d.type)}</p>
              {!rest ? (
                <>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><Clock size={11} /> ~{d.est_minutes} {t("minutes")}</p>
                  <ul className="mt-2.5 space-y-1 text-[11px] text-slate-400">
                    {d.exercises.slice(0, 2).map((e: Any) => <li key={e.exercise_slug} className="truncate">· {pick(exMap[e.exercise_slug], "name")}</li>)}
                    {d.exercises.length > 2 && <li className="text-slate-600">+{d.exercises.length - 2}</li>}
                  </ul>
                </>
              ) : <p className="mt-1 text-[11px] text-slate-500">{t("restDay").split(".")[0]}</p>}
              {d.logged_sets > 0 && <p className="absolute bottom-4 text-[11px] font-bold" style={{ color }}>{d.logged_sets} {t("sets")} ✓</p>}
            </motion.button>
          );
        })}
      </div>

      <Panel icon={Dumbbell} title={`${t(WEEKDAYS[detail?.weekday ?? 0])} · ${detail ? t(detail.type) : ""}`}
        subtitle={t("todaysExercisesSub")} accent={ACCENT.week}>
        {detail?.is_rest ? <p className="rounded-[14px] border border-white/[0.07] bg-[#18181b] p-6 text-sm text-slate-300">{t("restDay")}</p> : (
          <div className="grid gap-3 md:grid-cols-2">
            {(detail?.exercises ?? []).map((e: Any, i: number) => {
              const ph = exPhoto(e.exercise.slug);
              return (
                <button key={e.exercise_slug} onClick={() => onOpen(e)}
                  className="group flex items-center gap-4 rounded-[14px] border border-white/[0.07] bg-[#18181b] p-3 text-start transition hover:border-brand/40 hover:bg-white/[0.06]">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-black/40">
                    {ph ? <img src={ph} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[10px] text-slate-500">3D</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{pick(e.exercise, "name")}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{e.sets}×{e.reps} · {t("rir")} {e.rir}</p>
                  </div>
                  <ArrowRight size={15} className="shrink-0 text-slate-500 transition group-hover:text-sky rtl:rotate-180" />
                </button>
              );
            })}
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
        <span>{t("weekLegend")}</span>
        {["push", "pull", "legs", "upper", "lower", "rest"].map((k) => (
          <span key={k} className="flex items-center gap-1.5"><Dot color={DAY_ACCENT[k]} />{t(k)}</span>
        ))}
      </div>
    </div>
  );
}

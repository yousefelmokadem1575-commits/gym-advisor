import { useEffect, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { Any, api, iso } from "../lib/api";
import { useApp } from "../lib/ctx";
import { ACCENT } from "../lib/theme";
import { WEEKDAYS } from "../lib/i18n";
import { PageHeader, Panel } from "./ui";

export default function PrintView({ profile, exMap }: { profile: Any; exMap: Record<string, Any> }) {
  const { t, pick } = useApp();
  const [days, setDays] = useState<Any[]>([]);
  const [meal, setMeal] = useState<Any | null>(null);
  const [cits, setCits] = useState<Any[]>([]);
  useEffect(() => {
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    api.week(iso(d)).then(setDays); api.nutritionDay(iso(new Date())).then(setMeal); api.citations().then(setCits);
  }, []);
  const m = profile.metrics;
  async function pdf() { const b = await api.pdf(); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "gym-program.pdf"; a.click(); URL.revokeObjectURL(u); }

  return (
    <div className="space-y-7 lg:space-y-9 print-area" style={{ ["--accent" as any]: ACCENT.print }}>
      <div className="no-print">
        <PageHeader eyebrow={`${t("print")} · PDF`} title={t("printTitle")} subtitle={t("printSub")}
          action={<div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => window.print()}><Printer size={16} />{t("printNow")}</button>
            <button className="btn-ghost" onClick={pdf}><Download size={16} />{t("downloadPdf")}</button>
          </div>} />
      </div>

      <Panel icon={FileText} title={t("programOverview")} accent={ACCENT.print}>
        <h2 className="text-2xl font-extrabold text-white">{t("app")}</h2>
        <p className="mt-1 text-sm text-slate-400">
          {t(profile.goal)} · {t(profile.experience)} · {profile.days_per_week} {t("days")} · {m.calories} {t("kcal")} · {t("protein")} {m.protein_g} g · {t("carbs")} {m.carbs_g} g · {t("fat")} {m.fat_g} g
        </p>
      </Panel>

      {days.map((d, i) => (
        <div key={d.date} className="card card-pad print-day">
          <h3 className="mb-3 text-lg font-extrabold text-white">{t(WEEKDAYS[i])} — {t(d.type)}</h3>
          {d.type === "rest" ? <p className="text-sm text-slate-300">{t("restDay")}</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 text-start">#</th><th className="pb-2 text-start">{t("appShort")}</th><th className="pb-2 text-start">{t("machineCard")}</th>
                  <th className="pb-2 text-start">{t("sets")} × {t("reps")}</th><th className="pb-2 text-start">{t("rir")}</th><th className="pb-2 text-start">{t("restLabel")}</th>
                </tr></thead>
                <tbody>{d.exercises.map((e: Any, j: number) => {
                  const x = exMap[e.exercise_slug];
                  return (
                    <tr key={j} className="border-t border-white/10">
                      <td className="py-2 text-slate-500">{j + 1}</td>
                      <td className="py-2 font-semibold text-white">{pick(x, "name")}</td>
                      <td className="py-2 text-slate-300">{pick(x?.machine, "name")}</td>
                      <td className="py-2 text-slate-300">{e.sets} × {e.reps}</td>
                      <td className="py-2 text-slate-300">{e.rir}</td>
                      <td className="py-2 text-slate-300">{e.rest_sec}s</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </div>
      ))}

      {meal && (
        <div className="card card-pad print-day">
          <h3 className="mb-3 text-lg font-extrabold text-white">{t("mealPlanToday")}</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                <th className="pb-2 text-start">—</th><th className="pb-2 text-start">g</th><th className="pb-2 text-start">{t("kcal")}</th>
                <th className="pb-2 text-start">P</th><th className="pb-2 text-start">C</th><th className="pb-2 text-start">F</th>
              </tr></thead>
              <tbody>
                {meal.meals.map((mm: Any) => mm.items.map((it: Any, i: number) => (
                  <tr key={mm.meal + i} className="border-t border-white/10">
                    <td className="py-2 text-slate-300">{i === 0 ? <b className="text-white">{t(mm.meal)}: </b> : null}{pick(it, "name")}</td>
                    <td className="py-2 text-slate-300">{it.grams}</td><td className="py-2 text-slate-300">{it.kcal}</td>
                    <td className="py-2 text-slate-300">{it.protein}</td><td className="py-2 text-slate-300">{it.carbs}</td><td className="py-2 text-slate-300">{it.fat}</td>
                  </tr>
                )))}
                <tr className="border-t-2 border-white/25 font-bold text-white">
                  <td className="py-2">Total</td><td /><td className="py-2">{meal.totals.kcal}</td>
                  <td className="py-2">{meal.totals.protein}</td><td className="py-2">{meal.totals.carbs}</td><td className="py-2">{meal.totals.fat}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card card-pad print-day text-xs">
        <h3 className="mb-2 text-sm font-bold text-white">Sources</h3>
        <ul className="list-disc space-y-1 ps-5 text-slate-400">{cits.map((c) => <li key={c.key}>{c.source}: {c.title}{c.year ? ` (${c.year})` : ""}</li>)}</ul>
        <p className="mt-3 text-slate-500">{t("disclaimer")}</p>
      </div>
    </div>
  );
}

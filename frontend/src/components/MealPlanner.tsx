import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Replace, X, Salad, PieChart } from "lucide-react";
import { Any, api } from "../lib/api";
import { useApp } from "../lib/ctx";
import { ACCENT, MEAL_ACCENT } from "../lib/theme";
import SourceBadge from "./SourceBadge";
import { PageHeader, Panel } from "./ui";

const SRC = { source: "USDA", url: "https://fdc.nal.usda.gov/", title: "USDA FoodData Central", summary_en: "Nutrient values per 100 g from USDA FoodData Central.", summary_ar: "قيم المغذيات لكل 100 جم من USDA FoodData Central." };

const BARS = [
  { labelKey: "calories", valueKey: "kcal", maxKey: "calories", color: "#E8232A" },
  { labelKey: "protein", valueKey: "protein", maxKey: "protein_g", color: "#FF7A1A" },
  { labelKey: "carbs", valueKey: "carbs", maxKey: "carbs_g", color: "#FFB020" },
  { labelKey: "fat", valueKey: "fat", maxKey: "fat_g", color: "#CBD5E1" },
];

function Bar({ label, v, max, color }: { label: string; v: number; max: number; color: string }) {
  const pct = Math.min(100, max ? (v / max) * 100 : 0);
  return (
    <div className="rounded-[14px] border border-white/[0.07] bg-[#18181b] p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-xs font-bold" style={{ color }}>{label}</span>
        <span className="text-[11px] text-slate-400"><b className="text-slate-200">{Math.round(v)}</b> / {max}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} />
      </div>
    </div>
  );
}

export default function MealPlanner({ date, refreshKey, onChange }: { date: string; refreshKey: number; onChange: () => void }) {
  const { t, pick } = useApp();
  const [day, setDay] = useState<Any | null>(null);
  const [open, setOpen] = useState<{ meal: string; i: number; opts: Any[] } | null>(null);
  useEffect(() => { api.nutritionDay(date).then(setDay); setOpen(null); }, [date, refreshKey]);
  if (!day) return <p className="text-slate-400">{t("loading")}</p>;
  const tg = day.target;
  async function openSwap(meal: string, i: number) { setOpen({ meal, i, opts: await api.swapOptions(date, meal, i) }); }
  async function doSwap(slug: string) { if (!open) return; setDay(await api.swap({ day: date, meal: open.meal, item_index: open.i, replacement_slug: slug })); setOpen(null); onChange(); }

  return (
    <div className="space-y-7 lg:space-y-9" style={{ ["--accent" as any]: ACCENT.meals }}>
      <PageHeader eyebrow={`${date} · ${t("meals")}`} title={t("mealsTitle")} subtitle={t("mealsSub")} />

      <Panel icon={PieChart} title={t("whatToEat")} subtitle={t("whatToEatSub")} accent={ACCENT.meals}
        action={<SourceBadge cit={SRC} />}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {BARS.map((b) => (
            <Bar key={b.labelKey} color={b.color} label={t(b.labelKey)}
              v={(day.totals as Any)[b.valueKey] ?? 0} max={(tg as Any)[b.maxKey]} />
          ))}
        </div>
        <p className="mt-4 text-[11px] text-slate-500">{t("mealsNote")}</p>
      </Panel>

      <div className="grid gap-6 md:grid-cols-2 lg:gap-7">
        {day.meals.map((m: Any, idx: number) => {
          const color = MEAL_ACCENT[m.meal] ?? ACCENT.meals;
          const kcal = m.items.reduce((a: number, x: Any) => a + x.kcal, 0);
          const protein = m.items.reduce((a: number, x: Any) => a + x.protein, 0);
          return (
            <motion.div key={m.meal} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
              className="card card-pad" style={{ ["--accent" as any]: color }}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}>
                    <Salad size={17} />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-extrabold text-white">{t(m.meal)}</h3>
                    <p className="text-[11px] text-slate-400">{Math.round(protein)}g {t("protein")}</p>
                  </div>
                </div>
                <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}>{kcal} {t("kcal")}</span>
              </div>

              <div className="space-y-2.5">
                {m.items.map((it: Any, i: number) => (
                  <div key={i} className="rounded-[14px] border border-white/[0.07] bg-[#18181b] p-3.5">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">{pick(it, "name")} <span className="font-bold" style={{ color }}>{it.grams} g</span></p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{it.kcal} {t("kcal")} · P {it.protein} · C {it.carbs} · F {it.fat}</p>
                        <p className="mt-1 text-[11px] italic text-slate-500">{pick(it, "prep")}</p>
                      </div>
                      <button className="btn-quiet !px-2.5 !py-1.5 text-[11px]" onClick={() => openSwap(m.meal, i)}><Replace size={13} />{t("swap")}</button>
                    </div>
                    {open && open.meal === m.meal && open.i === i && (
                      <div className="mt-3 rounded-2xl border p-3" style={{ borderColor: `color-mix(in srgb, ${color} 35%, transparent)`, background: "rgba(0,0,0,0.35)" }}>
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-[11px] font-bold text-slate-300">{t("swapTitle")} · <span className="font-normal text-slate-500">{t("swapSub")}</span></p>
                          <button onClick={() => setOpen(null)} className="text-slate-400"><X size={13} /></button>
                        </div>
                        <div className="space-y-1">
                          {open.opts.map((o) => (
                            <button key={o.food_slug} onClick={() => doSwap(o.food_slug)}
                              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm hover:bg-white/[0.07]">
                              <span>{pick(o, "name")} · {o.grams} g</span>
                              <span className="text-[11px] text-slate-400">{o.kcal} {t("kcal")} · P{o.protein}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

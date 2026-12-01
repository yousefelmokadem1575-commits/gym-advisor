import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, CalendarDays, Dumbbell, HeartPulse, Sparkles, Target, User } from "lucide-react";
import { api, Any } from "../lib/api";
import { useApp } from "../lib/ctx";
import { PageHeader, Panel } from "./ui";
import { inkOn } from "../lib/theme";

const INJ = ["shoulder", "knee", "lower_back", "elbow", "wrist"];

const PROGRAMS = [
  { key: "full_body_3", days: 3, accent: "#E8232A" },
  { key: "ppl_3", days: 3, accent: "#FF7A1A" },
  { key: "upper_lower_4", days: 4, accent: "#FFB020" },
  { key: "ppl_6", days: 6, accent: "#CBD5E1" },
  { key: "arnold_6", days: 6, accent: "#F5F5F5" },
];

const ACSM = { source: "ACSM", year: 2009, url: "https://pubmed.ncbi.nlm.nih.gov/?term=Progression+models+in+resistance+training+for+healthy+adults", title: "Progression models in resistance training for healthy adults", summary_en: "Novices: 2-4 sets at 8-12 reps, 2-3 days/week per muscle group.", summary_ar: "للمبتدئين: 2-4 مجموعات بـ 8-12 تكرار و2-3 أيام في الأسبوع لكل عضلة." };
const ARNOLD = { source: "Muscle & Fitness", year: 2024, url: "https://www.muscleandfitness.com/workouts/workout-routines/ultimate-arnold-training-guide/", title: "The Ultimate Arnold Schwarzenegger Training Guide", summary_en: "Chest and back paired together, shoulders and arms together, legs on their own day.", summary_ar: "الصدر والضهر مع بعض، الكتف والدراعات مع بعض، والرجلين في يوم لوحدها." };

function Seg({ value, options, onChange, accent }: { value: any; options: [any, string][]; onChange: (v: any) => void; accent?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <button type="button" key={String(v)} onClick={() => onChange(v)}
          className="rounded-xl border px-4 py-2 text-sm font-semibold transition"
          style={value === v
            ? { borderColor: accent ?? "#E8232A", background: accent ?? "#E8232A", color: inkOn(accent ?? "#E8232A") }
            : { borderColor: "rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.04)", color: "#fff" }}>{label}</button>
      ))}
    </div>
  );
}

export default function Onboarding({ initial, onDone }: { initial?: Any | null; onDone: () => void }) {
  const { t } = useApp();
  const [f, setF] = useState<Any>(initial
    ? { ...initial, program: initial.program ?? "upper_lower_4" }
    : { age: 22, gender: "male", height_cm: 175, weight_kg: 75, body_fat_pct: "", experience: "beginner", program: "upper_lower_4", days_per_week: 4, injuries: [], goal: "bulk" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((p: Any) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      await api.saveProfile({
        age: +f.age, gender: f.gender, height_cm: +f.height_cm, weight_kg: +f.weight_kg,
        body_fat_pct: f.body_fat_pct === "" || f.body_fat_pct == null ? null : +f.body_fat_pct,
        experience: f.experience, program: f.program, days_per_week: +f.days_per_week,
        injuries: f.injuries, goal: f.goal,
      });
      onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }

  const num = (k: string, label: string, min: number, max: number, step = 1, optional = false) => (
    <div>
      <label className="label">{label}</label>
      <input type="number" className="input" min={min} max={max} step={step} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} required={!optional} />
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[1180px] px-5 py-8 lg:px-10 lg:py-12" style={{ ["--accent" as any]: "#FF8F70" }}>
      <PageHeader eyebrow={t("edit")} title={t("onboardTitle")} subtitle={t("onboardSub")} />

      <form onSubmit={submit} className="space-y-7 lg:space-y-8">
        <Panel icon={Dumbbell} title={t("programTitle")} subtitle={t("programSub")} accent="#F5F5F5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {PROGRAMS.map((p) => {
              const on = f.program === p.key;
              return (
                <button type="button" key={p.key} onClick={() => { set("program", p.key); set("days_per_week", p.days); }}
                  className="rounded-2xl border p-4 text-start transition"
                  style={on
                    ? { borderColor: p.accent, background: `color-mix(in srgb, ${p.accent} 10%, transparent)` }
                    : { borderColor: "rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.03)" }}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-extrabold" style={{ color: on ? p.accent : "#fff" }}>
                      <CalendarDays size={14} /> {t(`prog_${p.key}`)}
                    </span>
                    {on && <span className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-extrabold" style={{ background: p.accent, color: inkOn(p.accent) }}>✓</span>}
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-slate-400">{t(`prog_${p.key}_desc`)}</p>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span>{t("programSourceNote")}</span>
            <span className="chip text-slate-400"><BadgeCheck size={11} /> ACSM 2009</span>
            <a href={ARNOLD.url} target="_blank" rel="noreferrer" className="chip text-slate-300 hover:bg-white/10"><BadgeCheck size={11} /> Muscle &amp; Fitness</a>
          </div>
        </Panel>

        <Panel icon={User} title={t("basicData")} subtitle={t("basicDataSub")} accent="#FF8F70">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {num("age", t("age"), 14, 90)}
            {num("height_cm", t("height"), 120, 230)}
            {num("weight_kg", t("weight"), 35, 250, 0.1)}
            {num("body_fat_pct", t("bodyFat"), 3, 60, 0.1, true)}
            <div>
              <label className="label">{t("gender")}</label>
              <Seg accent="#FF8F70" value={f.gender} onChange={(v) => set("gender", v)} options={[["male", t("male")], ["female", t("female")]]} />
            </div>
            <div>
              <label className="label">{t("experience")}</label>
              <Seg accent="#FF8F70" value={f.experience} onChange={(v) => set("experience", v)} options={["beginner", "intermediate", "advanced"].map((x) => [x, t(x)] as [string, string])} />
            </div>
          </div>
        </Panel>

        <Panel icon={Target} title={t("goalSection")} subtitle={t("goalSectionSub")} accent="#FFB020">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">{t("goal")}</label>
              <Seg accent="#FFB020" value={f.goal} onChange={(v) => set("goal", v)} options={["bulk", "cut", "recomp"].map((x) => [x, t(x)] as [string, string])} />
            </div>
            <div>
              <label className="label">{t("days")}</label>
              <Seg accent="#FFB020" value={+f.days_per_week} onChange={(v) => set("days_per_week", v)} options={[2, 3, 4, 5, 6].map((x) => [x, String(x)] as [number, string])} />
            </div>
          </div>
        </Panel>

        <Panel icon={HeartPulse} title={t("injuries")} subtitle={t("injuriesSub")} accent="#F5F5F5">
          <div className="flex flex-wrap gap-2">
            {INJ.map((i) => {
              const on = f.injuries.includes(i);
              return (
                <button type="button" key={i} onClick={() => set("injuries", on ? f.injuries.filter((x: string) => x !== i) : [...f.injuries, i])}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold transition"
                  style={on ? { borderColor: "#F5F5F5", background: "rgba(245,245,245,0.16)", color: "#fbcfe8" }
                    : { borderColor: "rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.04)", color: "#fff" }}>{t(i)}</button>
              );
            })}
          </div>
        </Panel>

        {err && <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">{err}</p>}

        <div className="flex flex-wrap items-center gap-4">
          <button className="btn-primary px-7" disabled={busy}><Sparkles size={16} />{initial ? t("saveProfile") : t("generate")}</button>
          <p className="text-[11px] text-slate-500">{t("disclaimer")}</p>
        </div>
      </form>
    </div>
  );
}

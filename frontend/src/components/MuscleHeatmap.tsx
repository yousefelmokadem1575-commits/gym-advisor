import { useState } from "react";
import { Any } from "../lib/api";
import { useApp } from "../lib/ctx";

// Hotspots on the front body photo. x/y are percentages of the image. Muscles that are not visible from the front are shown as chips.
const SPOTS: { m: string; x: number; y: number; r: number }[] = [
  { m: "chest", x: 32, y: 27, r: 17 }, { m: "chest", x: 63, y: 27, r: 17 },
  { m: "front_delts", x: 14, y: 21, r: 10 }, { m: "front_delts", x: 85, y: 21, r: 10 },
  { m: "biceps", x: 12, y: 40, r: 10 }, { m: "biceps", x: 88, y: 40, r: 10 },
  { m: "forearms", x: 8, y: 61, r: 9 }, { m: "forearms", x: 91, y: 61, r: 9 },
  { m: "abs", x: 50, y: 49, r: 15 },
  { m: "quads", x: 31, y: 82, r: 14 }, { m: "quads", x: 66, y: 82, r: 14 },
];
const SHOWN = new Set(SPOTS.map((s) => s.m));

export default function MuscleHeatmap({ data }: { data: { planned: Any; done: Any } }) {
  const { t } = useApp();
  const [hover, setHover] = useState<string | null>(null);
  const name = (m: string) => (m === "lower_back" ? t("lower_back_m") : t(m));
  const planned = (m: string) => data.planned[m] || 0;
  const done = (m: string) => data.done[m] || 0;
  const others = Object.keys(data.planned).filter((m) => !SHOWN.has(m) && planned(m) > 0);
  const label = (m: string) => `${name(m)}: ${Math.round(done(m))} / ${Math.round(planned(m))} ${t("sets")}`;

  return (
    <div>
      <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#1b1f27]">
        <img src="/img/body-front.jpg" alt="" className="block w-full select-none" draggable={false} />
        {SPOTS.map((s, i) => {
          const p = planned(s.m), d = done(s.m);
          if (p <= 0) return null;
          const complete = d >= p;
          const color = complete ? "74,222,128" : "255,106,26";
          return (
            <button key={i} type="button" aria-label={label(s.m)}
              onMouseEnter={() => setHover(s.m)} onMouseLeave={() => setHover(null)} onClick={() => setHover(s.m)}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition hover:scale-110"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.r * 2}%`, aspectRatio: "1", background: `radial-gradient(circle, rgba(${color},${Math.min(0.9, 0.35 + p / 20)}) 0%, rgba(${color},0.25) 45%, transparent 70%)`, boxShadow: `0 0 18px rgba(${color},0.45)` }} />
          );
        })}
      </div>
      {others.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">{t("bodyOther")}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {others.map((m) => (
              <button key={m} type="button" onMouseEnter={() => setHover(m)} onMouseLeave={() => setHover(null)} onClick={() => setHover(m)}
                className="rounded-full border px-3 py-1 text-xs font-bold text-white"
                style={{ borderColor: `rgba(255,106,26,${Math.min(0.9, 0.3 + planned(m) / 16)})`, background: `rgba(255,106,26,${Math.min(0.5, 0.08 + planned(m) / 40)})` }}>
                {name(m)}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 h-5 text-center text-sm font-semibold text-brand">{hover ? label(hover) : ""}</p>
      <p className="text-center text-[11px] text-slate-500">{t("bodyMap")}</p>
    </div>
  );
}

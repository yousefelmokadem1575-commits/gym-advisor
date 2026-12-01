import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Repeat, Save, Timer, Image as ImageIcon, Box, Video, ChevronLeft, ChevronRight, Target, Wrench, TrendingUp, ClipboardList } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Any, api } from "../lib/api";
import { useApp } from "../lib/ctx";
import { ACCENT, exPhoto } from "../lib/theme";
import VideoPlayer from "./VideoPlayer";
import MachineSvg from "./MachineSvg";
import SourceBadge from "./SourceBadge";
import Trainer3D from "./Trainer3D";
import { PageHeader, Panel } from "./ui";
import { MistakesCard, TipsCard, riskOf } from "./TipCards";

export default function ExerciseStudio({ item, day, onClose, onRest, onSaved, onOpenExercise, nav }: { item: Any; day: string; onClose: () => void; onRest: (s: number) => void; onSaved: () => void; onOpenExercise: (alt: Any) => void; nav?: { index: number; total: number; prev?: () => void; next?: () => void } }) {
  const { t, lang, pick } = useApp();
  const ex = item.exercise;
  const photo = exPhoto(ex.slug);
  const [media, setMedia] = useState<"video" | "photo" | "3d">(photo ? "photo" : "3d");
  const [videos, setVideos] = useState<Any[] | null>(null);
  const video = videos && videos.length ? videos[0] : null;
  const [view, setView] = useState<"front" | "side">("side");
  const [alts, setAlts] = useState<Any[]>([]);
  const [prog, setProg] = useState<Any[]>([]);
  const [sets, setSets] = useState<Any[]>(() => Array.from({ length: item.sets }, (_, i) => {
    const l = item.logged_sets.find((s: Any) => s.set_no === i + 1);
    return { weight: l?.weight_kg ?? item.last_weight_kg ?? "", reps: l?.reps ?? "", saved: !!l };
  }));
  useEffect(() => { api.alternatives(ex.slug).then(setAlts).catch(() => {}); api.progress(ex.slug).then(setProg).catch(() => {}); }, [ex.slug]);
  useEffect(() => {
    setVideos(null);
    api.videos(ex.slug).then((v) => { setVideos(v); setMedia(v.length ? "video" : photo ? "photo" : "3d"); }).catch(() => { setVideos([]); setMedia(photo ? "photo" : "3d"); });
  }, [ex.slug]);

  async function save(i: number) {
    const s = sets[i];
    if (s.weight === "" || s.reps === "") return;
    await api.logSet({ day, exercise_slug: ex.slug, set_no: i + 1, weight_kg: +s.weight, reps: +s.reps, rir: item.rir });
    setSets((p) => p.map((x, j) => (j === i ? { ...x, saved: true } : x)));
    onRest(item.rest_sec); onSaved();
    api.progress(ex.slug).then(setProg);
  }

  const cues = lang === "ar" ? ex.cues_ar : ex.cues_en;
  const mist = lang === "ar" ? ex.mistakes_ar : ex.mistakes_en;

  return (
    <div className="space-y-7 lg:space-y-8" style={{ ["--accent" as any]: ACCENT.studio }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={onClose} className="btn-quiet -ms-2 text-slate-300"><ArrowLeft size={16} className="rtl:rotate-180" /> {t("backToToday")}</button>
        {nav && nav.total > 1 && (
          <div className="flex items-center gap-2">
            <button className="btn-ghost !px-3 !py-2 text-xs" disabled={!nav.prev} onClick={nav.prev}><ChevronLeft size={15} className="rtl:rotate-180" /> {t("prevExercise")}</button>
            <span className="text-xs font-bold text-slate-400">{nav.index + 1} / {nav.total}</span>
            <button className="btn-ghost !px-3 !py-2 text-xs" disabled={!nav.next} onClick={nav.next}>{t("nextExercise")} <ChevronRight size={15} className="rtl:rotate-180" /></button>
          </div>
        )}
      </div>

      <PageHeader eyebrow={`${t("studioTitle")} · ${item.sets} ${t("sets")} × ${item.reps}`} title={pick(ex, "name")} subtitle={t("studioSub")}
        action={<div className="flex flex-wrap items-center gap-2">
          <span className="chip text-slate-300">{t("rir")} {item.rir}</span>
          <span className="chip text-slate-300">{t("restLabel")} {item.rest_sec}s</span>
          <SourceBadge cit={ex.citation} />
        </div>} />

      <div className="grid gap-7 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
        {/* media */}
        <Panel accent={ACCENT.studio} className="overflow-hidden !p-0" delay={0.02}>
          <div className={`relative w-full overflow-hidden bg-black/50 ${media === "video" ? "aspect-video" : "aspect-[4/3]"}`}>
            {media === "video" ? (
              <VideoPlayer video={video} />
            ) : media === "photo" && photo ? (
              <img src={photo} alt={pick(ex, "name")} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full">
                <Trainer3D pattern={ex.pattern} primary={ex.primary_muscles} secondary={ex.secondary_muscles} view={view} />
              </div>
            )}
            {media !== "video" && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/90 via-transparent to-obsidian/25" />}

            <div className="absolute start-4 top-4 flex gap-1.5 rounded-2xl border border-white/10 bg-black/[0.55] p-1 backdrop-blur-md">
              <button onClick={() => setMedia("video")}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${media === "video" ? "bg-white text-black" : "text-slate-300"}`}>
                <Video size={12} /> {t("realVideo")}
              </button>
              <button onClick={() => setMedia("photo")} disabled={!photo}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition disabled:opacity-40 ${media === "photo" ? "bg-white text-black" : "text-slate-300"}`}>
                <ImageIcon size={12} /> {t("realPhoto")}
              </button>
              <button onClick={() => setMedia("3d")}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${media === "3d" ? "bg-white text-black" : "text-slate-300"}`}>
                <Box size={12} /> {t("trainer3d")}
              </button>
            </div>

            {media === "3d" && (
              <div className="absolute bottom-16 start-1/2 flex -translate-x-1/2 gap-1 rounded-xl border border-white/10 bg-black/[0.55] p-1 backdrop-blur">
                {(["front", "side"] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)} className={`rounded-lg px-3 py-1 text-[11px] font-bold ${view === v ? "bg-white text-black" : "text-white"}`}>{t(v)}</button>
                ))}
              </div>
            )}

            {media !== "video" && (
              <p className="absolute bottom-4 start-4 end-4 text-[11px] text-slate-400">
                {media === "photo" && photo ? t("photoNote") : t("noPhotoNote")}
              </p>
            )}
          </div>
          {media === "video" && video && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-white">{video.title}</p>
                <p className="text-[11px] text-slate-400">{t("videoBy")} {video.channel} · YouTube · {t("videoSourceNote")} {video.verified_at?.slice(0, 10)}</p>
              </div>
              <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-2 text-xs">{t("watchOnYoutube")}</a>
            </div>
          )}
        </Panel>

        {/* right column */}
        <div className="space-y-7">
          <Panel icon={Target} title={t("whatItDoes")} subtitle={t("whatItDoesSub")} accent={ACCENT.today} delay={0.06}>
            <div className="flex flex-wrap gap-2">
              {ex.primary_muscles.map((mm: string) => (
                <span key={mm} className="rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white">{t(mm === "lower_back" ? "lower_back_m" : mm)}</span>
              ))}
              {ex.secondary_muscles.map((mm: string) => (
                <span key={mm} className="rounded-full border border-brand/[0.35] px-3.5 py-1.5 text-xs font-semibold text-brand/90">{t(mm === "lower_back" ? "lower_back_m" : mm)}</span>
              ))}
            </div>
            {ex.citation && <p className="mt-4 text-[13px] leading-relaxed text-slate-400">{lang === "ar" ? ex.citation.summary_ar : ex.citation.summary_en}</p>}
          </Panel>

          <Panel icon={Wrench} title={t("machineCard")} subtitle={t("machineCardSub")} accent={ACCENT.week} delay={0.1}>
            <div className="flex items-center gap-5">
              <div className="grid h-28 w-36 shrink-0 place-items-center rounded-2xl border border-white/10 bg-black/30 p-2">
                <MachineSvg kind={ex.machine.kind} slug={ex.machine.slug} />
              </div>
              <div>
                <p className="text-[15px] font-bold text-white">{pick(ex.machine, "name")}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">{pick(ex.machine, "setup")}</p>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      {/* technique + mistakes */}
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8" data-testid="tips-mistakes">
        <TipsCard title={t("technique")} sub={t("techniqueSub")} items={cues} />
        <MistakesCard title={t("mistakesCard")} sub={t("mistakesSub")} items={mist} tagOf={(m) => t(riskOf(m))} />
      </div>

      {/* log + progress */}
      <div className="grid gap-7 lg:grid-cols-2 lg:gap-8">
        <Panel icon={ClipboardList} title={t("logCard")} subtitle={t("logCardSub")} accent={ACCENT.today} delay={0.22}
          action={item.last_weight_kg != null ? <span className="chip text-slate-400">{t("lastTime")}: {item.last_weight_kg} {t("kg")}</span> : undefined}>
          <div className="space-y-2.5">
            {sets.map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-xs font-bold text-slate-300">{i + 1}</span>
                <input type="number" placeholder={t("kg")} className="input !h-11 !py-0 text-sm" value={s.weight}
                  onChange={(e) => setSets((p) => p.map((x, j) => (j === i ? { ...x, weight: e.target.value, saved: false } : x)))} />
                <input type="number" placeholder={t("reps")} className="input !h-11 !py-0 text-sm" value={s.reps}
                  onChange={(e) => setSets((p) => p.map((x, j) => (j === i ? { ...x, reps: e.target.value, saved: false } : x)))} />
                <button onClick={() => save(i)} className={`btn-ghost !h-11 !w-11 !shrink-0 !p-0 ${s.saved ? "!border-white !bg-white !text-black" : ""}`}><Save size={15} /></button>
              </div>
            ))}
          </div>
          <button className="btn-ghost mt-4" onClick={() => onRest(item.rest_sec)}><Timer size={15} />{t("restTimer")} {item.rest_sec}s</button>
        </Panel>

        <Panel icon={TrendingUp} title={t("strengthCard")} subtitle={t("strengthCardSub")} accent={ACCENT.week} delay={0.26}>
          {prog.length ? (
            <div className="h-56">
              <ResponsiveContainer>
                <LineChart data={prog} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: "#7c8698", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#7c8698", fontSize: 10 }} width={40} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#12121c", border: "1px solid #2a2a38", borderRadius: 14, fontSize: 12 }} />
                  <Line dataKey="e1rm" stroke="#FF7A1A" strokeWidth={3} dot={{ r: 3, fill: "#FF7A1A" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="rounded-[14px] border border-white/[0.07] bg-[#18181b] px-4 py-8 text-center text-sm text-slate-500">—</p>}
        </Panel>
      </div>

      {alts.length > 0 && (
        <Panel icon={Repeat} title={t("altsCard")} subtitle={t("altsCardSub")} accent={ACCENT.profile} delay={0.3}>
          <div className="flex flex-wrap gap-2.5">
            {alts.map((a) => (
              <button key={a.slug} onClick={() => onOpenExercise(a)} className="btn-ghost">
                {pick(a, "name")} <span className="text-xs font-normal text-slate-400">· {pick(a.machine, "name")}</span>
              </button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

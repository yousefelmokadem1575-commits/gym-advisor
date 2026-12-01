import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, Plus, X } from "lucide-react";
import { useApp } from "../lib/ctx";

export default function RestTimer({ seconds, runId, onClose }: { seconds: number; runId: number; onClose: () => void }) {
  const { t } = useApp();
  const [left, setLeft] = useState(seconds);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setLeft(seconds); setPaused(false); }, [runId, seconds]);
  useEffect(() => {
    if (paused || left <= 0) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [paused, left]);
  useEffect(() => { if (left === 0) { try { navigator.vibrate?.(300); } catch {} } }, [left]);
  const R = 30, C = 2 * Math.PI * R, pct = Math.max(0, left) / seconds;
  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, "0"), ss = String(Math.max(0, left) % 60).padStart(2, "0");
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
        className="no-print fixed bottom-40 start-4 z-40 flex items-center gap-3 rounded-card border border-white/[0.12] bg-panel/95 p-3 pe-4 shadow-soft backdrop-blur-xl lg:bottom-8">
        <div className="relative">
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={R} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="none" />
            <circle cx="36" cy="36" r={R} stroke="#E8232A" strokeWidth="6" fill="none" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 36 36)" style={{ transition: "stroke-dashoffset 1s linear" }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-[13px] font-extrabold text-white">{mm}:{ss}</span>
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t("restTimer")}</p>
          <div className="flex gap-1">
            <button className="btn-quiet !p-2" onClick={() => setPaused(!paused)}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>
            <button className="btn-quiet !p-2 text-[11px]" onClick={() => setLeft((l) => l + 30)}><Plus size={12} />30</button>
            <button className="btn-quiet !p-2" onClick={onClose}><X size={14} /></button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

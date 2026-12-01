import { motion } from "framer-motion";
import { AlertTriangle, ListChecks } from "lucide-react";

/** Pick a short risk tag for a mistake from its text (English or Arabic). */
export function riskOf(text: string): "riskInjury" | "riskJoint" | "riskStability" | "riskResult" {
  const x = text.toLowerCase();
  if (/(arch|round|lock|snap|jerk|bounc|swing|momentum|hyperext|yank|ظهر|قوس|تقوس|رج|ارتداد|تأرجح|قفل|مفرط)/.test(x)) return "riskInjury";
  if (/(shoulder|elbow|wrist|knee|flare|90|joint|كتف|مرفق|رسغ|ركبة|الرسغ|مفتوح)/.test(x)) return "riskJoint";
  if (/(lift|off the|feet|hips|heel|bench|balance|slip|unstable|رفع|الحوض|الكعب|ثبات|القدم)/.test(x)) return "riskStability";
  return "riskResult";
}

const CARD = "relative overflow-hidden rounded-[22px] border p-5 backdrop-blur-xl lg:p-7";

export function TipsCard({ title, sub, items }: { title: string; sub: string; items: string[] }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
      className={CARD} style={{ borderColor: "rgba(34,197,94,0.28)", background: "radial-gradient(120% 90% at 100% 0%, rgba(34,197,94,0.20), rgba(17,17,19,0.96) 62%)" }}>
      <header className="mb-6 flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-400"><ListChecks size={20} /></span>
        <div>
          <h2 className="text-[22px] font-extrabold leading-tight text-white">{title}</h2>
          <p className="mt-1 text-[13px] text-slate-400">{sub}</p>
        </div>
      </header>
      <ol className="relative space-y-5">
        <span className="absolute bottom-4 top-4 w-px bg-emerald-400/25 start-[17px]" aria-hidden />
        {items.map((c, i) => (
          <li key={c} className="relative flex items-start gap-4">
            <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-emerald-400/50 bg-[#0d1a12] text-[12px] font-extrabold text-emerald-400">{String(i + 1).padStart(2, "0")}</span>
            <p className="pt-1.5 text-[15px] font-bold leading-snug text-white">{c}</p>
          </li>
        ))}
      </ol>
    </motion.section>
  );
}

export function MistakesCard({ title, sub, items, tagOf }: { title: string; sub: string; items: string[]; tagOf: (m: string) => string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
      className={CARD} style={{ borderColor: "rgba(248,70,70,0.28)", background: "radial-gradient(120% 90% at 0% 0%, rgba(239,68,68,0.20), rgba(17,17,19,0.96) 62%)" }}>
      <header className="mb-4 flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-red-400/30 bg-red-400/10 text-red-400"><AlertTriangle size={20} /></span>
        <div>
          <h2 className="text-[22px] font-extrabold leading-tight text-white">{title}</h2>
          <p className="mt-1 text-[13px] text-slate-400">{sub}</p>
        </div>
      </header>
      <ul>
        {items.map((m) => (
          <li key={m} className="flex items-center gap-3 border-t border-white/[0.07] py-4 first:border-t-0">
            <span className="h-2 w-2 shrink-0 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
            <p className="flex-1 text-[15px] font-bold leading-snug text-white">{m}</p>
            <span className="shrink-0 rounded-md border border-red-400/25 bg-red-400/10 px-2 py-1 text-[10px] font-bold text-red-300">{tagOf(m)}</span>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}

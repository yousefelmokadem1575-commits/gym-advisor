import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

/** Page title block: eyebrow, big title, one-line explanation of what the page is for. */
export function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5 lg:mb-10">
      <div className="max-w-3xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white lg:text-[42px]">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** A panel with a coloured icon, a title and a sentence saying what the panel is for. */
export function Panel({
  icon: Icon, title, subtitle, children, className = "", accent, action, delay = 0,
}: {
  icon?: LucideIcon; title?: string; subtitle?: string; children: ReactNode;
  className?: string; accent?: string; action?: ReactNode; delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay }}
      className={`card card-pad ${className}`}
      style={(accent ? { "--accent": accent } : undefined) as any}
    >
      {(title || subtitle || action) && (
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {Icon && (
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full accent-soft">
                <Icon size={18} />
              </span>
            )}
            <div>
              {title && <h2 className="text-[17px] font-extrabold text-white">{title}</h2>}
              {subtitle && <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** Small labelled number used in stat rows. */
export function Stat({ label, value, unit, accent }: { label: string; value: string | number; unit?: string; accent?: string }) {
  return (
    <div className="rounded-[14px] border border-white/[0.07] bg-[#18181b] px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-extrabold" style={accent ? { color: accent } : undefined}>
        {value} {unit && <span className="text-xs font-semibold text-slate-400">{unit}</span>}
      </p>
    </div>
  );
}

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <span className="inline-block rounded-full" style={{ width: size, height: size, background: color }} />;
}

/** Brand mark: hexagon (from the gym's ceiling lights) with a dumbbell. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <span className="hex-clip grid shrink-0 place-items-center bg-brand text-white shadow-brand" style={{ width: size, height: size }} aria-hidden>
      <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></svg>
    </span>
  );
}

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, MessageCircle, Minimize2, Send, X } from "lucide-react";
import { Any, api } from "../lib/api";
import { useApp } from "../lib/ctx";
import SourceBadge from "./SourceBadge";

export default function ChatDrawer({ date, exerciseSlug }: { date: string; exerciseSlug?: string }) {
  const { t, lang } = useApp();
  const [open, setOpen] = useState(false), [full, setFull] = useState(false);
  const [msgs, setMsgs] = useState<Any[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open && !msgs.length) api.chatHistory().then(setMsgs).catch(() => {}); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const m = text.trim(); if (!m || busy) return;
    setText(""); setMsgs((p) => [...p, { role: "user", content: m }]); setBusy(true);
    try { const r = await api.chat({ message: m, lang, day: date, exercise_slug: exerciseSlug ?? null }); setMsgs((p) => [...p, { role: "assistant", content: r.reply, sources: r.sources }]); }
    catch (x: any) { setMsgs((p) => [...p, { role: "assistant", content: x.message }]); } finally { setBusy(false); }
  }
  return (
    <div className="no-print">
      {!open && (
        <button onClick={() => setOpen(true)} aria-label={t("coach")}
          className="fixed bottom-24 end-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-[0_18px_40px_-18px_rgba(232,35,42,0.9)] transition hover:brightness-110 lg:bottom-8">
          <MessageCircle size={22} />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
            className={`fixed z-50 flex flex-col overflow-hidden rounded-card border border-white/[0.12] bg-panel/95 shadow-soft backdrop-blur-2xl ${full ? "inset-3" : "bottom-4 end-4 h-[34rem] w-[calc(100vw-2rem)] max-w-[440px]"}`}>
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-extrabold text-white"><span className="h-2 w-2 rounded-full bg-brand" />{t("coach")}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{t("chatSub")}</p>
              </div>
              <div className="flex gap-1">
                <button className="btn-quiet !p-2" onClick={() => setFull(!full)}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
                <button className="btn-quiet !p-2" onClick={() => setOpen(false)}><X size={14} /></button>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed ${m.role === "user" ? "bg-brand text-white" : "border border-white/10 bg-white/[0.05] text-slate-200"}`}>
                    {m.content}
                    {m.sources?.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{m.sources.slice(0, 3).map((s: Any) => <SourceBadge key={s.key} cit={s} />)}</div>}
                  </div>
                </div>
              ))}
              {busy && <p className="text-xs text-slate-400">…</p>}<div ref={end} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
              <input className="input !py-2.5" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("chatPlaceholder")} />
              <button className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand text-white disabled:opacity-50" disabled={busy}><Send size={16} className="rtl:rotate-180" /></button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

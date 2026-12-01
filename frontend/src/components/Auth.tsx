import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Languages } from "lucide-react";
import { api, setToken } from "../lib/api";
import { useApp } from "../lib/ctx";
import { Logo } from "./ui";

export default function Auth({ onDone }: { onDone: () => void }) {
  const { t, lang, setLang } = useApp();
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [code, setCode] = useState("");
  const [newPw, setNewPw] = useState("");
  const [info, setInfo] = useState("");
  const [devCode, setDevCode] = useState("");
  const [f, setF] = useState({ email: "", password: "", name: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(""); setInfo("");
    try {
      if (mode === "forgot") {
        const r = await api.forgot({ email: f.email });
        setDevCode(r.dev_code || ""); setInfo(t("codeSent")); setMode("reset");
        return;
      }
      if (mode === "reset") {
        await api.resetPassword({ email: f.email, code: code.trim(), new_password: newPw });
        setInfo(t("resetDone")); setCode(""); setNewPw(""); setDevCode(""); setF({ ...f, password: "" }); setMode("login");
        return;
      }
      const r = mode === "login" ? await api.login(f) : await api.register(f);
      setToken(r.access_token);
      onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }

  const points = [t("authPoint1"), t("authPoint2"), t("authPoint3")];

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-2">
      <button className="btn-ghost fixed end-4 top-4 z-30 !py-2" onClick={() => setLang(lang === "en" ? "ar" : "en")}>
        <Languages size={15} />{t("language")}
      </button>

      {/* video half */}
      <div className="relative hidden overflow-hidden lg:block">
        <video className="absolute inset-0 h-full w-full object-cover" src="/video/gym-bg.mp4" autoPlay muted loop playsInline preload="auto" poster="/img/gym/legpress.jpg" />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/[0.55] to-obsidian/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/40 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <Logo size={48} />
            <p className="text-lg font-extrabold text-white">{t("app")}</p>
          </div>
          <div className="max-w-lg">
            <h1 className="text-[40px] font-extrabold leading-[1.1] text-white xl:text-[46px]">{t("authHeadline")}</h1>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-300">{t("authSub")}</p>
            <ul className="mt-7 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/[0.15] text-brand"><Check size={13} /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* form half, over a photo */}
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 lg:px-10">
        <img src="/img/gym/hexagon.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[center_30%] opacity-70 lg:opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/[0.85] via-obsidian/75 to-obsidian/95" />
        <div className="absolute inset-0 bg-[radial-gradient(600px_320px_at_50%_0%,rgba(232,35,42,0.08),transparent_70%)]" />

        <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-[440px]">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <Logo size={42} />
            <p className="text-base font-extrabold text-white">{t("app")}</p>
          </div>

          <form onSubmit={submit} className="card p-7 lg:p-9">
            <p className="eyebrow mb-2">{t("login")}</p>
            <h2 className="text-2xl font-extrabold text-white">{mode === "login" ? t("authFormTitle") : mode === "register" ? t("register") : t("forgotTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{mode === "forgot" || mode === "reset" ? t("forgotSub") : t("authFormSub")}</p>

            <div className="mt-7 space-y-4">
              {mode === "register" && (
                <div><label className="label">{t("name")}</label>
                  <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
              )}
              <div><label className="label">{t("email")}</label>
                <input type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
              {(mode === "login" || mode === "register") && (
                <div><label className="label">{t("password")}</label>
                  <input type="password" required minLength={6} className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
                  {mode === "login" && (
                    <button type="button" className="mt-2 text-xs font-bold text-brand" onClick={() => { setMode("forgot"); setErr(""); setInfo(""); }}>{t("forgotLink")}</button>
                  )}
                </div>
              )}
              {mode === "reset" && (
                <>
                  {devCode && <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">{t("devCode")} <b className="tracking-widest">{devCode}</b></p>}
                  <div><label className="label">{t("codeLabel")}</label>
                    <input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className="input text-center text-xl tracking-[0.5em]" dir="ltr" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></div>
                  <div><label className="label">{t("newPassword")}</label>
                    <input type="password" required minLength={6} className="input" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></div>
                </>
              )}
            </div>

            {info && <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300">{info}</p>}
            {err && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300">{err}</p>}

            <button className="btn-primary mt-6 w-full" disabled={busy}>{mode === "login" ? t("login") : mode === "register" ? t("register") : mode === "forgot" ? t("sendCode") : t("resetBtn")}</button>

            {mode === "reset" && (
              <p className="mt-4 text-center text-sm"><button type="button" className="font-bold text-brand" onClick={() => { setMode("forgot"); setErr(""); setInfo(""); }}>{t("resendCode")}</button></p>
            )}
            <p className="mt-5 text-center text-sm text-slate-400">
              {mode === "forgot" || mode === "reset" ? (
                <button type="button" className="font-bold text-brand" onClick={() => { setMode("login"); setErr(""); setInfo(""); }}>{t("backToLogin")}</button>
              ) : (<>
                {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
                <button type="button" className="font-bold text-brand" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); setInfo(""); }}>
                  {mode === "login" ? t("register") : t("login")}
                </button></>)}
            </p>
          </form>
          <p className="mt-4 text-center text-[11px] text-slate-500">{t("disclaimer")}</p>
        </motion.div>
      </div>
    </div>
  );
}

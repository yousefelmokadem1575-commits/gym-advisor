import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Lang, tr } from "./i18n";

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string; pick: (o: any, base: string) => any; }
const C = createContext<Ctx>(null as any);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>((localStorage.getItem("lang") as Lang) || "en");
  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const t = (k: string) => tr(lang, k);
  // pick(obj, "name") -> obj.name_ar / obj.name_en
  const pick = (o: any, base: string) => (o ? o[`${base}_${lang}`] ?? o[`${base}_en`] : "");
  return <C.Provider value={{ lang, setLang, t, pick }}>{children}</C.Provider>;
}

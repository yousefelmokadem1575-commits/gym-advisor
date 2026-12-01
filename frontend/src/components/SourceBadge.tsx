import { BadgeCheck } from "lucide-react";
import { Any } from "../lib/api";
import { useApp } from "../lib/ctx";

export default function SourceBadge({ cit }: { cit?: Any | null }) {
  const { t, lang } = useApp();
  if (!cit) return null;
  const summary = lang === "ar" ? cit.summary_ar : cit.summary_en;
  return (
    <a href={cit.url} target="_blank" rel="noreferrer" title={`${t("source")}: ${cit.title}${cit.year ? ` (${cit.year})` : ""}\n${summary}`}
       className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand hover:bg-brand/20">
      <BadgeCheck size={11} /> {cit.source}{cit.year ? ` ${cit.year}` : ""}
    </a>
  );
}

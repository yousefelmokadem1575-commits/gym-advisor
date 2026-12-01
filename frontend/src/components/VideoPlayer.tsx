import { useState } from "react";
import { ExternalLink, Play, VideoOff } from "lucide-react";
import { Any } from "../lib/api";
import { useApp } from "../lib/ctx";

/** Real human demonstration. The iframe only loads after a click (lazy), and only for videos verified as embeddable.
 *  If a video cannot be embedded we show its thumbnail and a clear "Watch on YouTube" button. Nothing is rehosted. */
export default function VideoPlayer({ video }: { video: Any | null }) {
  const { t } = useApp();
  const [playing, setPlaying] = useState(false);

  if (!video) {
    return (
      <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_40%,rgba(232,35,42,0.12),transparent_60%)] p-8 text-center">
        <div className="max-w-xs">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/[0.06] text-slate-400"><VideoOff size={20} /></span>
          <p className="text-sm font-bold text-white">{t("noVideoTitle")}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{t("noVideoBody")}</p>
        </div>
      </div>
    );
  }

  if (playing && video.embeddable) {
    return (
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${video.video_id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
        title={video.title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" />
    );
  }

  return (
    <div className="absolute inset-0">
      <img src={video.thumbnail_url} alt={video.title} loading="lazy" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
      <div className="absolute inset-0 grid place-items-center">
        {video.embeddable ? (
          <button onClick={() => setPlaying(true)} aria-label={t("playVideo")}
            className="grid h-[72px] w-[72px] place-items-center rounded-full bg-brand text-white shadow-brand transition hover:scale-105"><Play size={28} className="ms-1" fill="currentColor" /></button>
        ) : (
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn-primary"><ExternalLink size={16} /> {t("watchOnYoutube")}</a>
        )}
      </div>
    </div>
  );
}

"""Exercise video discovery and verification. Metadata only: nothing is downloaded or rehosted."""
from datetime import datetime

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Exercise, ExerciseVideo

OEMBED = "https://www.youtube.com/oembed"
THUMB = "https://i.ytimg.com/vi/{vid}/hqdefault.jpg"


def watch_url(video_id: str) -> str:
    return f"https://www.youtube.com/watch?v={video_id}"


def check_oembed(video_id: str) -> dict | None:
    """Returns oEmbed data when the video exists and may be embedded (401/403 = embedding disabled, 404 = gone)."""
    try:
        r = httpx.get(OEMBED, params={"url": watch_url(video_id), "format": "json"}, timeout=10)
    except httpx.HTTPError:
        return None
    return r.json() if r.status_code == 200 else None


def verify_all(db: Session) -> list[tuple[str, str]]:
    """Re-check every stored video. Failed ones become 'watch on YouTube' (embeddable=False); unreachable ones are left unchanged."""
    out = []
    for v in db.query(ExerciseVideo).all():
        try:
            r = httpx.get(OEMBED, params={"url": v.url, "format": "json"}, timeout=10)
        except httpx.HTTPError:
            out.append((v.exercise_slug, "network error, unchanged")); continue
        v.embeddable = r.status_code == 200
        v.verified_at = datetime.utcnow()
        out.append((v.exercise_slug, "embeddable" if v.embeddable else f"not embeddable ({r.status_code})"))
    db.commit()
    return out


def refresh_from_youtube(db: Session, slug: str, max_results: int = 5) -> int:
    """Uses the YouTube Data API (needs YOUTUBE_API_KEY) to add candidate videos for an exercise.
    Only videos whose status says embeddable are stored as embeddable; the first stored video per exercise is the curated one."""
    if not settings.youtube_api_key:
        raise RuntimeError("YOUTUBE_API_KEY is not configured")
    ex = db.query(Exercise).filter_by(slug=slug).first()
    if not ex:
        raise LookupError("exercise not found")
    q = f"{ex.name_en} proper form tutorial"
    s = httpx.get("https://www.googleapis.com/youtube/v3/search", timeout=15, params={
        "part": "snippet", "type": "video", "q": q, "maxResults": max_results, "videoEmbeddable": "true",
        "safeSearch": "strict", "key": settings.youtube_api_key})
    s.raise_for_status()
    items = s.json().get("items", [])
    added = 0
    for it in items:
        vid = it["id"]["videoId"]
        if db.query(ExerciseVideo).filter_by(exercise_slug=slug, video_id=vid).first():
            continue
        sn = it["snippet"]
        db.add(ExerciseVideo(exercise_slug=slug, provider="youtube", video_id=vid, url=watch_url(vid), title=sn["title"][:300],
                             channel=sn["channelTitle"][:160], thumbnail_url=THUMB.format(vid=vid), embeddable=True,
                             origin="youtube_api", verified_at=datetime.utcnow()))
        added += 1
    db.commit()
    return added

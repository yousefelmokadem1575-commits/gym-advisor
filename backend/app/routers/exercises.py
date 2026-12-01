from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Citation, Exercise, ExerciseVideo, Machine
from ..security import current_user
from ..services import videos as video_svc

router = APIRouter(tags=["exercises"])


def cit_out(c: Citation) -> dict:
    return {"key": c.key, "source": c.source, "title": c.title, "authors": c.authors, "year": c.year, "journal": c.journal, "url": c.url,
            "summary_en": c.summary_en, "summary_ar": c.summary_ar}


def ex_out(e: Exercise, cit: Citation | None = None) -> dict:
    m = e.machine
    return {"slug": e.slug, "name_en": e.name_en, "name_ar": e.name_ar, "category": e.category, "pattern": e.pattern,
            "primary_muscles": e.primary_muscles, "secondary_muscles": e.secondary_muscles, "alternatives": e.alternatives, "avoid_for": e.avoid_for,
            "cues_en": e.cues_en, "cues_ar": e.cues_ar, "mistakes_en": e.mistakes_en, "mistakes_ar": e.mistakes_ar,
            "wger_category": e.wger_category, "citation_key": e.citation_key, "citation": cit_out(cit) if cit else None,
            "machine": {"slug": m.slug, "name_en": m.name_en, "name_ar": m.name_ar, "kind": m.kind, "setup_en": m.setup_en, "setup_ar": m.setup_ar}}


@router.get("/exercises")
def list_exercises(category: str | None = None, muscle: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Exercise)
    if category:
        q = q.filter(Exercise.category == category)
    rows = q.order_by(Exercise.name_en).all()
    cits = {c.key: c for c in db.query(Citation).all()}
    if muscle:
        rows = [e for e in rows if muscle in e.primary_muscles or muscle in e.secondary_muscles]
    return [ex_out(e, cits.get(e.citation_key)) for e in rows]


@router.get("/exercises/{slug}")
def get_exercise(slug: str, db: Session = Depends(get_db)):
    e = db.query(Exercise).filter_by(slug=slug).first()
    if not e:
        raise HTTPException(404, "Exercise not found")
    return ex_out(e, db.query(Citation).filter_by(key=e.citation_key).first())


@router.get("/exercises/{slug}/alternatives")
def alternatives(slug: str, db: Session = Depends(get_db)):
    e = db.query(Exercise).filter_by(slug=slug).first()
    if not e:
        raise HTTPException(404, "Exercise not found")
    alts = db.query(Exercise).filter(Exercise.slug.in_(e.alternatives or [])).all()
    if not alts:  # fall back on same primary muscle
        alts = [x for x in db.query(Exercise).all() if x.slug != slug and set(x.primary_muscles) & set(e.primary_muscles)][:3]
    return [ex_out(a) for a in alts]


@router.get("/machines")
def machines(db: Session = Depends(get_db)):
    return [{"slug": m.slug, "name_en": m.name_en, "name_ar": m.name_ar, "kind": m.kind, "setup_en": m.setup_en, "setup_ar": m.setup_ar} for m in db.query(Machine).all()]


@router.get("/citations")
def citations(db: Session = Depends(get_db)):
    return [cit_out(c) for c in db.query(Citation).all()]


def video_out(v: ExerciseVideo) -> dict:
    return {"provider": v.provider, "video_id": v.video_id, "url": v.url, "title": v.title, "channel": v.channel,
            "thumbnail_url": v.thumbnail_url, "embeddable": v.embeddable, "origin": v.origin,
            "verified_at": v.verified_at.isoformat() if v.verified_at else None}


@router.get("/exercises/{slug}/videos")
def exercise_videos(slug: str, db: Session = Depends(get_db)):
    """Real human demonstrations for the exercise. An empty list means none is stored: the UI shows an honest fallback."""
    if not db.query(Exercise).filter_by(slug=slug).first():
        raise HTTPException(404, "Exercise not found")
    rows = db.query(ExerciseVideo).filter_by(exercise_slug=slug).order_by(ExerciseVideo.origin.desc(), ExerciseVideo.id).all()
    return [video_out(v) for v in rows]


@router.post("/exercises/{slug}/videos/refresh")
def refresh_videos(slug: str, user=Depends(current_user), db: Session = Depends(get_db)):
    """Pulls extra candidates through the YouTube Data API. Only works when YOUTUBE_API_KEY is set on the server."""
    try:
        return {"added": video_svc.refresh_from_youtube(db, slug)}
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    except LookupError:
        raise HTTPException(404, "Exercise not found")

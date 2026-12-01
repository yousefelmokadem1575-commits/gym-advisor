"""Run: python -m app.seed   (idempotent: upserts by slug/key)"""
from .database import Base, SessionLocal, engine
from . import models
from datetime import datetime

from .seed_data import CITATIONS, EXERCISES, FOODS, MACHINES
from .services.videos import THUMB, watch_url
from .video_data import CURATED


def run():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    try:
        for c in CITATIONS:
            row = db.query(models.Citation).filter_by(key=c["key"]).first() or models.Citation(key=c["key"])
            for k, v in c.items():
                setattr(row, k, v)
            db.add(row)
        for slug, ne, na, kind, se, sa in MACHINES:
            row = db.query(models.Machine).filter_by(slug=slug).first() or models.Machine(slug=slug)
            row.name_en, row.name_ar, row.kind, row.setup_en, row.setup_ar = ne, na, kind, se, sa
            db.add(row)
        db.flush()
        for e in EXERCISES:
            row = db.query(models.Exercise).filter_by(slug=e["slug"]).first() or models.Exercise(slug=e["slug"])
            for k, v in e.items():
                setattr(row, k, v)
            db.add(row)
        for slug, ne, na, role, kcal, p, c, f, fib, micro, pe, pa in FOODS:
            row = db.query(models.Food).filter_by(slug=slug).first() or models.Food(slug=slug)
            row.name_en, row.name_ar, row.role = ne, na, role
            row.kcal, row.protein, row.carbs, row.fat, row.fiber = kcal, p, c, f, fib
            row.micro_note, row.prep_en, row.prep_ar = micro, pe, pa
            db.add(row)
        for slug, (vid, title, channel) in CURATED.items():
            row = db.query(models.ExerciseVideo).filter_by(exercise_slug=slug, video_id=vid).first() or models.ExerciseVideo(exercise_slug=slug, video_id=vid)
            row.provider, row.url, row.title, row.channel = "youtube", watch_url(vid), title, channel
            row.thumbnail_url, row.origin = THUMB.format(vid=vid), "curated"
            if row.verified_at is None:
                row.embeddable, row.verified_at = True, datetime(2026, 11, 30)
            db.add(row)
        db.commit()
        print(f"Seeded {len(CITATIONS)} citations, {len(MACHINES)} machines, {len(EXERCISES)} exercises, {len(FOODS)} foods.")
    finally:
        db.close()


if __name__ == "__main__":
    run()

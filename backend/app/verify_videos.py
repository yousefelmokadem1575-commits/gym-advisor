"""Run: python -m app.verify_videos   (re-checks every stored video against YouTube's oEmbed endpoint)"""
from .database import SessionLocal
from .services.videos import verify_all

if __name__ == "__main__":
    db = SessionLocal()
    try:
        for slug, status in verify_all(db):
            print(f"{slug:32s} {status}")
    finally:
        db.close()

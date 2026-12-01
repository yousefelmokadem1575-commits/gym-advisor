from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from .config import settings
from .database import Base, SessionLocal, engine
from .models import Exercise
from .routers import advisor_chat, auth, exercises, export_pdf, nutrition, profile, programs, workouts


def _ensure_columns() -> None:
    """Tiny forward-migration for databases created by an older version (no Alembic in this project)."""
    insp = inspect(engine)
    if "profiles" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("profiles")}
    if "program" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE profiles ADD COLUMN program VARCHAR(30) DEFAULT 'upper_lower_4'"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    _ensure_columns()
    db = SessionLocal()
    try:
        from .models import ExerciseVideo
        if db.query(Exercise).count() == 0 or db.query(ExerciseVideo).count() == 0:  # auto-seed on first run (also adds videos to older databases)
            from .seed import run
            run()
    finally:
        db.close()
    yield


app = FastAPI(title="AI Gym & Muscle Building Advisor", version="3.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
for r in (auth, profile, workouts, exercises, nutrition, advisor_chat, export_pdf, programs):
    app.include_router(r.router)


@app.get("/health")
def health():
    return {"status": "ok"}


# Serve the built frontend (same origin) when it exists, e.g. in the Docker image.
_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _dist.is_dir():
    app.mount("/", StaticFiles(directory=str(_dist), html=True), name="frontend")

from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Citation, Exercise, Plan, User, WorkoutLog
from ..schemas import SetLogIn
from ..security import current_user
from .exercises import ex_out

router = APIRouter(prefix="/workouts", tags=["workouts"])


def _plan(db: Session, user: User) -> dict:
    plan = db.query(Plan).filter_by(user_id=user.id).first()
    if not plan:
        raise HTTPException(409, "Complete onboarding first")
    return plan.data


def day_view(db: Session, user: User, d: date) -> dict:
    data = _plan(db, user)["days"][str(d.weekday())]
    cits = {c.key: c for c in db.query(Citation).all()}
    exmap = {e.slug: e for e in db.query(Exercise).all()}
    logs = db.query(WorkoutLog).filter_by(user_id=user.id, day=d).all()
    by_ex = defaultdict(list)
    for l in logs:
        by_ex[l.exercise_slug].append({"set_no": l.set_no, "weight_kg": l.weight_kg, "reps": l.reps, "rir": l.rir})
    exercises = []
    for p in data["exercises"]:
        e = exmap[p["exercise_slug"]]
        last = db.query(WorkoutLog).filter(WorkoutLog.user_id == user.id, WorkoutLog.exercise_slug == e.slug, WorkoutLog.day < d).order_by(WorkoutLog.day.desc(), WorkoutLog.set_no).first()
        exercises.append({**p, "exercise": ex_out(e, cits.get(e.citation_key)), "logged_sets": by_ex.get(e.slug, []),
                          "last_weight_kg": last.weight_kg if last else None})
    return {"date": d.isoformat(), "weekday": d.weekday(), "type": data["type"], "est_minutes": data.get("est_minutes"),
            "target_muscles": data.get("target_muscles", []), "exercises": exercises, "is_rest": data["type"] == "rest"}


@router.get("/today")
def today(day: date | None = None, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return day_view(db, user, day or date.today())


@router.get("/week")
def week(start: date | None = None, user: User = Depends(current_user), db: Session = Depends(get_db)):
    start = start or (date.today() - timedelta(days=date.today().weekday()))
    plan = _plan(db, user)["days"]
    out = []
    for i in range(7):
        d = start + timedelta(days=i)
        pd = plan[str(d.weekday())]
        done = db.query(WorkoutLog).filter_by(user_id=user.id, day=d).count()
        out.append({"date": d.isoformat(), "weekday": d.weekday(), "type": pd["type"], "n_exercises": len(pd["exercises"]),
                    "est_minutes": pd.get("est_minutes"), "logged_sets": done, "exercises": pd["exercises"]})
    return out


@router.post("/log")
def log_set(body: SetLogIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.query(WorkoutLog).filter_by(user_id=user.id, day=body.day, exercise_slug=body.exercise_slug, set_no=body.set_no).first() or WorkoutLog(
        user_id=user.id, day=body.day, exercise_slug=body.exercise_slug, set_no=body.set_no, weight_kg=0, reps=1)
    row.weight_kg, row.reps, row.rir = body.weight_kg, body.reps, body.rir
    db.add(row); db.commit()
    return {"ok": True}


@router.get("/progress/{slug}")
def progress(slug: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(WorkoutLog).filter_by(user_id=user.id, exercise_slug=slug).order_by(WorkoutLog.day).all()
    best = {}
    for r in rows:
        e1rm = r.weight_kg * (1 + r.reps / 30)  # Epley estimate
        best[r.day] = max(best.get(r.day, 0), e1rm)
    return [{"day": d.isoformat(), "e1rm": round(v, 1)} for d, v in sorted(best.items())]


@router.get("/heatmap")
def heatmap(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Weekly hard-set count per muscle: primary = 1 set, secondary = 0.5 set (planned vs completed in the last 7 days)."""
    exmap = {e.slug: e for e in db.query(Exercise).all()}
    planned, done = defaultdict(float), defaultdict(float)
    for d in _plan(db, user)["days"].values():
        for p in d["exercises"]:
            e = exmap[p["exercise_slug"]]
            for m in e.primary_muscles: planned[m] += p["sets"]
            for m in e.secondary_muscles: planned[m] += p["sets"] * 0.5
    since = date.today() - timedelta(days=6)
    for l in db.query(WorkoutLog).filter(WorkoutLog.user_id == user.id, WorkoutLog.day >= since).all():
        e = exmap.get(l.exercise_slug)
        if not e: continue
        for m in e.primary_muscles: done[m] += 1
        for m in e.secondary_muscles: done[m] += 0.5
    return {"planned": planned, "done": done}

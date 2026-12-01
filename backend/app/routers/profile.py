from datetime import date, datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import MealPlanDay, Plan, Profile, User, WeightLog
from ..schemas import ProfileIn, WeightIn
from ..security import current_user
from ..services.nutrition import compute_metrics
from ..services.planner import DEFAULT_PROGRAM, PROGRAMS, build_plan

router = APIRouter(prefix="/profile", tags=["profile"])


def profile_out(p: Profile) -> dict:
    return {"age": p.age, "gender": p.gender, "height_cm": p.height_cm, "weight_kg": p.weight_kg, "body_fat_pct": p.body_fat_pct,
            "experience": p.experience, "program": getattr(p, "program", DEFAULT_PROGRAM), "days_per_week": p.days_per_week, "injuries": p.injuries, "goal": p.goal, "metrics": p.metrics}


@router.get("")
def get_profile(user: User = Depends(current_user)):
    return profile_out(user.profile) if user.profile else None


@router.put("")
def put_profile(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    p = user.profile or Profile(user_id=user.id)
    for k, v in body.model_dump().items():
        if k == "program" and v is None:
            continue
        setattr(p, k, v)
    # the program owns the number of training days, so the two can never disagree
    if getattr(p, "program", None) not in PROGRAMS:
        p.program = DEFAULT_PROGRAM
    p.days_per_week = len(PROGRAMS[p.program]["days"])
    p.metrics = compute_metrics(p.age, p.gender, p.height_cm, p.weight_kg, p.body_fat_pct, p.days_per_week, p.goal)
    db.add(p); db.flush()
    plan = db.query(Plan).filter_by(user_id=user.id).first() or Plan(user_id=user.id, data={})
    plan.data = build_plan(db, p)
    plan.updated_at = datetime.utcnow()
    db.add(plan)
    db.query(MealPlanDay).filter_by(user_id=user.id).delete()  # macros changed: regenerate meals lazily
    if not db.query(WeightLog).filter_by(user_id=user.id, day=date.today()).first():
        db.add(WeightLog(user_id=user.id, day=date.today(), weight_kg=p.weight_kg))
    db.commit(); db.refresh(p)
    return profile_out(p)


@router.post("/weight")
def log_weight(body: WeightIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    day = body.day or date.today()
    row = db.query(WeightLog).filter_by(user_id=user.id, day=day).first() or WeightLog(user_id=user.id, day=day, weight_kg=body.weight_kg)
    row.weight_kg = body.weight_kg
    db.add(row); db.commit()
    return {"ok": True}


@router.get("/weights")
def weights(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(WeightLog).filter_by(user_id=user.id).order_by(WeightLog.day).all()
    return [{"day": r.day.isoformat(), "weight_kg": r.weight_kg} for r in rows]

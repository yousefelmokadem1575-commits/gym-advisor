from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ChatMessage, User
from ..schemas import ChatIn
from ..security import current_user
from ..services import coach
from .exercises import cit_out
from .nutrition import get_or_create_day
from .workouts import day_view

router = APIRouter(prefix="/advisor-chat", tags=["advisor-chat"])


@router.get("/history")
def history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(ChatMessage).filter_by(user_id=user.id).order_by(ChatMessage.id.desc()).limit(40).all()
    return [{"role": r.role, "content": r.content, "sources": r.sources, "at": r.created_at.isoformat()} for r in reversed(rows)]


@router.post("")
async def chat(body: ChatIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = body.day or date.today()
    profile = user.profile
    today, nutrition = None, None
    if profile:
        try:
            v = day_view(db, user, d)
            today = {"type": v["type"], "exercises": [e["exercise"]["name_en"] + f" {e['sets']}x{e['reps']}" for e in v["exercises"]]}
            nutrition = get_or_create_day(db, user, d).data["target"]
        except Exception:
            pass
    ex = coach._find_exercise(db, body.message, body.exercise_slug)
    cites = coach.retrieve(db, body.message, extra_keys=[ex.citation_key] if ex else None)
    prior = db.query(ChatMessage).filter_by(user_id=user.id).order_by(ChatMessage.id.desc()).limit(8).all()
    hist = [{"role": m.role, "content": m.content} for m in reversed(prior)]
    answer = await coach.ask_llm(coach.system_prompt(profile, today, nutrition, cites, body.lang), hist, body.message)
    if not answer:
        answer = coach.rule_based(db, body.message, body.lang, profile, ex, cites)
    sources = [cit_out(c) for c in cites]
    db.add(ChatMessage(user_id=user.id, role="user", content=body.message))
    db.add(ChatMessage(user_id=user.id, role="assistant", content=answer, sources=sources))
    db.commit()
    return {"reply": answer, "sources": sources}

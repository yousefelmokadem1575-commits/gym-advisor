from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Citation
from ..services.planner import PROGRAMS

router = APIRouter(prefix="/programs", tags=["programs"])


@router.get("")
def list_programs(db: Session = Depends(get_db)):
    """The splits the app can build, with the source behind each one."""
    cits = {c.key: c for c in db.query(Citation).all()}
    out = []
    for key, p in PROGRAMS.items():
        c = cits.get(p["source"])
        out.append({
            "key": key,
            "days": len(p["days"]),
            "split": p["split"],
            "name_en": p["name_en"],
            "name_ar": p["name_ar"],
            "source": None if not c else {"key": c.key, "source": c.source, "title": c.title, "year": c.year, "url": c.url,
                                          "summary_en": c.summary_en, "summary_ar": c.summary_ar},
        })
    return out

from datetime import date

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Food, MealPlanDay, User
from ..schemas import SwapIn
from ..security import current_user
from ..services.nutrition import apply_swap, build_day, swap_candidates

router = APIRouter(prefix="/nutrition", tags=["nutrition"])


def get_or_create_day(db: Session, user: User, d: date) -> MealPlanDay:
    if not user.profile:
        raise HTTPException(409, "Complete onboarding first")
    row = db.query(MealPlanDay).filter_by(user_id=user.id, day=d).first()
    if not row:
        row = MealPlanDay(user_id=user.id, day=d, data=build_day(db, user.profile.metrics, d.toordinal()))
        db.add(row); db.commit(); db.refresh(row)
    return row


@router.get("/day")
def day(day: date | None = None, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = day or date.today()
    return {"date": d.isoformat(), **get_or_create_day(db, user, d).data}


@router.get("/swap-options")
def swap_options(day: date, meal: str, item_index: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = get_or_create_day(db, user, day)
    m = next((m for m in row.data["meals"] if m["meal"] == meal), None)
    if not m or item_index >= len(m["items"]):
        raise HTTPException(404, "Item not found")
    return swap_candidates(db, m["items"][item_index])


@router.post("/swap")
def swap(body: SwapIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = get_or_create_day(db, user, body.day)
    try:
        data = apply_swap(db, row.data, body.meal, body.item_index, body.replacement_slug)
    except ValueError:
        raise HTTPException(400, "Invalid swap")
    row.data = {**data}
    db.add(row); db.commit()
    return {"date": body.day.isoformat(), **row.data}


@router.get("/foods")
def foods(role: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Food)
    if role:
        q = q.filter(Food.role == role)
    return [{"slug": f.slug, "name_en": f.name_en, "name_ar": f.name_ar, "role": f.role, "kcal": f.kcal, "protein": f.protein, "carbs": f.carbs, "fat": f.fat, "fiber": f.fiber, "micro_note": f.micro_note} for f in q.all()]


@router.get("/usda-search")
async def usda_search(q: str, user: User = Depends(current_user)):
    """Live lookup in USDA FoodData Central (needs USDA_API_KEY)."""
    if not settings.usda_api_key:
        raise HTTPException(503, "Set USDA_API_KEY to enable live USDA lookups")
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.get("https://api.nal.usda.gov/fdc/v1/foods/search", params={"query": q, "pageSize": 8, "api_key": settings.usda_api_key})
    if r.status_code != 200:
        raise HTTPException(502, "USDA service error")
    out = []
    for f in r.json().get("foods", []):
        n = {x.get("nutrientName"): x.get("value") for x in f.get("foodNutrients", [])}
        out.append({"fdc_id": f.get("fdcId"), "description": f.get("description"), "kcal": n.get("Energy"), "protein": n.get("Protein"),
                    "carbs": n.get("Carbohydrate, by difference"), "fat": n.get("Total lipid (fat)"), "url": f"https://fdc.nal.usda.gov/fdc-app.html#/food-details/{f.get('fdcId')}/nutrients"})
    return out

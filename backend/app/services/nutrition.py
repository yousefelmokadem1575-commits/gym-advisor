"""Energy and macro maths (Mifflin-St Jeor, ISSN / Helms 2014 / Morton 2018 based macro rules) and meal generation."""
from sqlalchemy.orm import Session

from ..models import Food

ACTIVITY = {2: 1.375, 3: 1.45, 4: 1.55, 5: 1.65, 6: 1.725}
GOAL_ADJ = {"bulk": 1.10, "cut": 0.80, "recomp": 0.95}


def compute_metrics(age, gender, height_cm, weight_kg, body_fat_pct, days, goal) -> dict:
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + (5 if gender == "male" else -161)
    tdee = bmr * ACTIVITY.get(days, 1.55)
    minor = age < 18
    if minor:  # no deficit or surplus prescriptions under 18: balanced, maintenance-level eating and general education only
        goal = "recomp"
        calories = round(tdee)
        protein_per_kg = 1.6
    else:
        calories = round(tdee * GOAL_ADJ[goal])
        protein_per_kg = {"bulk": 2.0, "cut": 2.3, "recomp": 2.2}[goal]
    protein = round(protein_per_kg * weight_kg)
    fat = max(round(0.25 * calories / 9), round(0.7 * weight_kg))
    if goal == "cut":
        fat = max(round(0.22 * calories / 9), round(0.6 * weight_kg))
    carbs = max(round((calories - protein * 4 - fat * 9) / 4), 0)
    lean = round(weight_kg * (1 - body_fat_pct / 100), 1) if body_fat_pct else None
    return {
        "bmr": round(bmr), "tdee": round(tdee), "calories": calories,
        "protein_g": protein, "carbs_g": carbs, "fat_g": fat,
        "lean_mass_kg": lean, "minor": minor, "activity_factor": ACTIVITY.get(days, 1.55),
        "sources": ["mifflin-1990", "morton-protein-2018", "helms-2014"],
    }


# slot -> share of daily macros, and rotating templates: (protein food, carb food, fat food, veg/fruit food)
SLOTS = [("breakfast", 0.22), ("pre_workout", 0.12), ("post_workout", 0.16), ("lunch", 0.25), ("dinner", 0.20), ("snacks", 0.05)]
TEMPLATES = {
    "breakfast": [("whole-eggs", "oats", "peanut-butter", "banana"), ("greek-yogurt", "oats", "almonds", "apple"), ("egg-whites", "baladi-bread", "olive-oil", "green-salad"), ("whole-eggs", "fava-beans", "olive-oil", "orange")],
    "pre_workout": [("greek-yogurt", "banana", "almonds", None), ("cottage-cheese", "dates", "peanut-butter", None), ("whey", "oats", "almonds", None)],
    "post_workout": [("whey", "white-rice", "olive-oil", "banana"), ("chicken-breast", "white-rice", "olive-oil", "orange"), ("tuna-water", "potato", "olive-oil", "apple")],
    "lunch": [("chicken-breast", "white-rice", "olive-oil", "broccoli"), ("lean-beef", "pasta", "olive-oil", "green-salad"), ("white-fish", "sweet-potato", "olive-oil", "spinach"), ("chicken-breast", "brown-rice", "tahini", "green-salad")],
    "dinner": [("salmon", "potato", "olive-oil", "green-salad"), ("chicken-breast", "sweet-potato", "avocado", "broccoli"), ("lean-beef", "brown-rice", "olive-oil", "spinach"), ("tuna-water", "chickpeas", "tahini", "green-salad")],
    "snacks": [("cottage-cheese", "apple", "almonds", None), ("greek-yogurt", "orange", "peanut-butter", None)],
}
CAPS = {"protein": (30, 450), "carb": (0, 600), "fat": (0, 60), "veg": (80, 200), "fruit": (100, 180)}


def _item(food: Food, grams: float) -> dict:
    k = grams / 100
    return {"food_slug": food.slug, "name_en": food.name_en, "name_ar": food.name_ar, "grams": round(grams),
            "kcal": round(food.kcal * k), "protein": round(food.protein * k, 1), "carbs": round(food.carbs * k, 1), "fat": round(food.fat * k, 1),
            "prep_en": food.prep_en, "prep_ar": food.prep_ar, "role": food.role, "source": "usda-fdc"}


def _clamp(v, lo, hi):
    return max(lo, min(hi, v))


def build_day(db: Session, metrics: dict, day_ordinal: int) -> dict:
    foods = {f.slug: f for f in db.query(Food).all()}
    meals = []
    for slot, share in SLOTS:
        tpl = TEMPLATES[slot][day_ordinal % len(TEMPLATES[slot])]
        p_t, c_t, f_t = metrics["protein_g"] * share, metrics["carbs_g"] * share, metrics["fat_g"] * share
        pf, cf, ff = foods[tpl[0]], foods[tpl[1]], foods[tpl[2]]
        extra = foods[tpl[3]] if tpl[3] else None
        items = []
        extra_item = None
        if extra:
            lo, hi = CAPS[extra.role]
            extra_item = _item(extra, _clamp(120 if extra.role != "fruit" else 120, lo, hi))
        ex_c = extra_item["carbs"] if extra_item else 0
        ex_p = extra_item["protein"] if extra_item else 0
        p_g = _clamp((p_t * 0.72 - ex_p) / pf.protein * 100 if pf.protein else 0, *CAPS["protein"])
        if pf.slug == "whey":
            p_g = _clamp(p_g, 20, 50)
        prot = _item(pf, p_g)
        c_need = max(c_t - ex_c - prot["carbs"], 0)
        carb = _item(cf, _clamp(c_need / cf.carbs * 100 if cf.carbs else 0, *CAPS["carb"]))
        f_need = max(f_t - prot["fat"] - carb["fat"] - (extra_item["fat"] if extra_item else 0), 0)
        fat = _item(ff, _clamp(f_need / ff.fat * 100 if ff.fat else 0, *CAPS["fat"]))
        items = [prot, carb, fat] + ([extra_item] if extra_item else [])
        items = [i for i in items if i["grams"] > 0]
        meals.append({"meal": slot, "items": items})
    _rebalance(foods, meals, metrics)
    return {"meals": meals, "totals": totals(meals), "target": {k: metrics[k] for k in ("calories", "protein_g", "carbs_g", "fat_g")}}


def _rescale(foods, it, factor):
    f = foods[it["food_slug"]]
    new = _item(f, max(10, it["grams"] * factor))
    new["role"] = it["role"]
    it.update(new)


def _rebalance(foods, meals, metrics):
    """Pull protein and calories close to target after per-meal rounding (two passes)."""
    for _ in range(2):
        t = totals(meals)
        prot_items = [i for m in meals for i in m["items"] if i["role"] == "protein"]
        other_p = t["protein"] - sum(i["protein"] for i in prot_items)
        have = sum(i["protein"] for i in prot_items)
        if have and t["protein"] > metrics["protein_g"] * 1.05:
            fac = max(0.5, (metrics["protein_g"] - other_p) / have)
            for i in prot_items:
                if i["grams"] > 60 or foods[i["food_slug"]].slug != "whey":
                    _rescale(foods, i, fac)
        t = totals(meals)
        carb_items = [i for m in meals for i in m["items"] if i["role"] == "carb"]
        ck = sum(i["kcal"] for i in carb_items)
        if ck:
            fac = max(0.6, min(1.6, (ck + metrics["calories"] - t["kcal"]) / ck))
            for i in carb_items:
                _rescale(foods, i, fac)


def totals(meals: list) -> dict:
    t = {"kcal": 0, "protein": 0.0, "carbs": 0.0, "fat": 0.0}
    for m in meals:
        for i in m["items"]:
            t["kcal"] += i["kcal"]; t["protein"] += i["protein"]; t["carbs"] += i["carbs"]; t["fat"] += i["fat"]
    return {k: round(v, 1) if isinstance(v, float) else v for k, v in t.items()}


def swap_candidates(db: Session, item: dict, limit: int = 6) -> list[dict]:
    """Same-role foods, portion scaled so the item's dominant macro (or kcal for veg/fruit) is matched."""
    cur = db.query(Food).filter_by(slug=item["food_slug"]).first()
    role = item["role"]
    out = []
    for f in db.query(Food).filter(Food.role == role, Food.slug != item["food_slug"]).all():
        if role == "protein":
            ratio = item["protein"] / f.protein * 100 if f.protein else None
        elif role == "carb":
            ratio = item["carbs"] / f.carbs * 100 if f.carbs else None
        elif role == "fat":
            ratio = item["fat"] / f.fat * 100 if f.fat else None
        else:
            ratio = item["kcal"] / f.kcal * 100 if f.kcal else None
        if not ratio:
            continue
        ratio = _clamp(ratio, 10, 700)
        new = _item(f, ratio)
        err = abs(new["kcal"] - item["kcal"]) / max(item["kcal"], 1)
        out.append((err, new))
    out.sort(key=lambda x: x[0])
    return [n for _, n in out[:limit]]


def apply_swap(db: Session, day_data: dict, meal: str, idx: int, slug: str) -> dict:
    for m in day_data["meals"]:
        if m["meal"] == meal:
            old = m["items"][idx]
            for cand in swap_candidates(db, old, limit=50):
                if cand["food_slug"] == slug:
                    m["items"][idx] = cand
                    day_data["totals"] = totals(day_data["meals"])
                    return day_data
    raise ValueError("Invalid swap")

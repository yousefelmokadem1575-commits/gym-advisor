"""Builds a weekly split from the chosen program, experience, goal and injuries.

Programs: 3-day full body and 3-day PPL follow ACSM 2009 progression guidance; upper/lower and 6-day PPL
follow Schoenfeld 2016 (frequency) and 2017 (volume); the Arnold split follows his classic body-part pairing
(chest + back, shoulders + arms, legs) as described by Muscle & Fitness and BarBend.
"""
from sqlalchemy.orm import Session

from ..models import Exercise

DAYS = {
    "push": ["bench-press", "incline-smith-press", "shoulder-press-machine", "cable-fly", "lateral-raise", "triceps-pushdown", "overhead-triceps-extension"],
    "pull": ["lat-pulldown", "seated-cable-row", "chest-supported-row", "face-pull", "barbell-curl", "hammer-curl"],
    "legs": ["back-squat", "leg-press", "romanian-deadlift", "leg-extension", "leg-curl", "standing-calf-raise", "cable-crunch"],
    "upper": ["incline-smith-press", "lat-pulldown", "shoulder-press-machine", "chest-supported-row", "lateral-raise", "triceps-pushdown", "barbell-curl"],
    "lower": ["leg-press", "romanian-deadlift", "leg-extension", "leg-curl", "hip-thrust", "standing-calf-raise", "cable-crunch"],
    "full_a": ["back-squat", "bench-press", "lat-pulldown", "lateral-raise", "barbell-curl", "cable-crunch"],
    "full_b": ["leg-press", "shoulder-press-machine", "seated-cable-row", "romanian-deadlift", "triceps-pushdown", "standing-calf-raise"],
    "full_c": ["hip-thrust", "incline-smith-press", "chest-supported-row", "cable-fly", "hammer-curl", "face-pull"],
    # Arnold split: chest and back in the same session, shoulders and arms in the same session, legs alone.
    "chest_back": ["bench-press", "incline-smith-press", "cable-fly", "lat-pulldown", "seated-cable-row", "chest-supported-row", "face-pull"],
    "shoulders_arms": ["shoulder-press-machine", "lateral-raise", "barbell-curl", "hammer-curl", "triceps-pushdown", "overhead-triceps-extension"],
}
FOCUS = {
    "push": ["chest", "front_delts", "side_delts", "triceps"],
    "pull": ["lats", "upper_back", "rear_delts", "biceps"],
    "legs": ["quads", "hamstrings", "glutes", "calves"],
    "upper": ["chest", "lats", "side_delts", "triceps", "biceps"],
    "lower": ["quads", "hamstrings", "glutes", "calves"],
    "full_a": ["quads", "chest", "lats"],
    "full_b": ["glutes", "front_delts", "upper_back"],
    "full_c": ["glutes", "chest", "upper_back"],
    "chest_back": ["chest", "lats", "upper_back"],
    "shoulders_arms": ["front_delts", "side_delts", "biceps", "triceps"],
}
COMPOUND = {"bench-press", "back-squat", "leg-press", "romanian-deadlift", "lat-pulldown", "seated-cable-row", "chest-supported-row",
            "shoulder-press-machine", "incline-smith-press", "hip-thrust"}

PROGRAMS = {
    "full_body_3": {"days": [0, 2, 4], "split": ["full_a", "full_b", "full_c"],
                    "name_en": "3 days · Full body", "name_ar": "3 أيام · جسم كامل", "source": "acsm-progression"},
    "ppl_3": {"days": [0, 2, 4], "split": ["push", "pull", "legs"],
              "name_en": "3 days · Push / Pull / Legs", "name_ar": "3 أيام · دفع / سحب / رجلين", "source": "acsm-progression"},
    "upper_lower_4": {"days": [0, 1, 3, 4], "split": ["upper", "lower", "upper", "lower"],
                      "name_en": "4 days · Upper / Lower", "name_ar": "4 أيام · علوي / سفلي", "source": "schoenfeld-frequency-2016"},
    "ppl_6": {"days": [0, 1, 2, 3, 4, 5], "split": ["push", "pull", "legs", "push", "pull", "legs"],
              "name_en": "6 days · Push / Pull / Legs", "name_ar": "6 أيام · دفع / سحب / رجلين", "source": "schoenfeld-volume-2017"},
    "arnold_6": {"days": [0, 1, 2, 3, 4, 5], "split": ["chest_back", "shoulders_arms", "legs", "chest_back", "shoulders_arms", "legs"],
                 "name_en": "6 days · Arnold split", "name_ar": "6 أيام · تقسيم أرنولد", "source": "arnold-split"},
}
DEFAULT_PROGRAM = "upper_lower_4"


def program_key(profile) -> str:
    key = getattr(profile, "program", None)
    return key if key in PROGRAMS else DEFAULT_PROGRAM


def _prescription(slug: str, exp: str, goal: str) -> dict:
    comp = slug in COMPOUND
    sets = {"beginner": 3, "intermediate": 3 if not comp else 4, "advanced": 4 if comp else 3}[exp]
    reps = "6-10" if comp else "10-15"
    if slug in ("lateral-raise", "standing-calf-raise", "face-pull", "cable-crunch"):
        reps = "12-20"
    if goal == "cut" and comp:
        reps = "6-10"
    rir = {"beginner": 3, "intermediate": 2, "advanced": 1}[exp] if comp else {"beginner": 2, "intermediate": 1, "advanced": 0}[exp]
    return {"sets": sets, "reps": reps, "rir": rir, "rpe": 10 - rir, "rest_sec": 150 if comp else 90}


def build_plan(db: Session, profile) -> dict:
    ex = {e.slug: e for e in db.query(Exercise).all()}
    key = program_key(profile)
    prog = PROGRAMS[key]
    days = {str(d): {"type": "rest", "exercises": []} for d in range(7)}
    injuries = set(profile.injuries or [])
    for wd, dtype in zip(prog["days"], prog["split"]):
        picked = []
        for slug in DAYS[dtype]:
            e = ex[slug]
            if injuries & set(e.avoid_for or []):
                alt = next((a for a in e.alternatives if a in ex and not (injuries & set(ex[a].avoid_for or [])) and a not in picked and a not in DAYS[dtype]), None)
                if not alt:
                    continue
                slug = alt
            if slug in picked:
                continue
            picked.append(slug)
        if profile.experience == "beginner" and len(picked) > 6:
            picked = picked[:6]
        presc = [{"exercise_slug": s, **_prescription(s, profile.experience, profile.goal)} for s in picked]
        mins = round(sum(p["sets"] * (45 + p["rest_sec"]) for p in presc) / 60 + 8)
        days[str(wd)] = {"type": dtype, "exercises": presc, "est_minutes": mins, "target_muscles": FOCUS[dtype]}
    return {"days": days, "split": prog["split"], "program": key, "program_days": prog["days"],
            "sources": list(dict.fromkeys([prog["source"], "acsm-progression", "schoenfeld-frequency-2016", "schoenfeld-volume-2017", "schoenfeld-rest-2016"]))}

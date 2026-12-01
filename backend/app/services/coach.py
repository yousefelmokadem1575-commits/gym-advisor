"""Context-aware coach: retrieves citations (keyword RAG), builds a grounded system prompt, calls an OpenAI-compatible LLM if configured,
otherwise answers with a rule-based engine using the same exercise/citation/food data."""
import re

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Citation, Exercise, Food, Profile

PAIN_WORDS = ["pain", "hurt", "sore", "pinch", "ache", "sharp", "ألم", "وجع", "بيوجع", "بيوجعني", "بيوجعنى", "عور", "شد", "تنميل"]
BUSY_WORDS = ["occupied", "busy", "taken", "in use", "someone", "no machine", "مشغول", "مشغولة", "محجوز", "حد عليها", "مفيش ماكينة", "مش فاضي"]
SUPP_WORDS = ["creatine", "caffeine", "supplement", "whey", "protein powder", "كرياتين", "كافيين", "مكمل", "مكملات", "واي"]
FOOD_WORDS = ["eat", "meal", "calorie", "macro", "food", "protein", "carb", "أكل", "وجبة", "سعرات", "بروتين", "كارب", "ماكروز"]

JOINT_BY_WORD = {"shoulder": ["shoulder", "كتف"], "knee": ["knee", "ركبة"], "lower_back": ["lower back", "back", "ضهر", "ظهر"], "elbow": ["elbow", "مرفق"], "wrist": ["wrist", "رسغ", "ايد", "إيد"]}


def retrieve(db: Session, text: str, extra_keys: list[str] | None = None, limit: int = 4) -> list[Citation]:
    words = set(re.findall(r"[a-zA-Z\u0600-\u06FF]{3,}", text.lower()))
    scored = []
    for c in db.query(Citation).all():
        hay = (c.keywords + " " + c.title).lower()
        score = sum(1 for w in words if w in hay)
        if extra_keys and c.key in extra_keys:
            score += 2
        if score:
            scored.append((score, c))
    scored.sort(key=lambda x: -x[0])
    return [c for _, c in scored[:limit]]


def _find_exercise(db: Session, text: str, current: str | None) -> Exercise | None:
    t = text.lower()
    for e in db.query(Exercise).all():
        if e.name_en.lower() in t or e.name_ar in text or e.slug.replace("-", " ") in t:
            return e
    return db.query(Exercise).filter_by(slug=current).first() if current else None


def system_prompt(profile: Profile | None, plan_today: dict | None, nutrition: dict | None, cites: list[Citation], lang: str) -> str:
    p = "no profile yet"
    if profile:
        m = profile.metrics
        p = (f"{profile.age}y {profile.gender}, {profile.height_cm} cm, {profile.weight_kg} kg, BF {profile.body_fat_pct}%, {profile.experience}, "
             f"{profile.days_per_week} days/week, goal {profile.goal}, injuries {profile.injuries or 'none'}; target {m.get('calories')} kcal, "
             f"P{m.get('protein_g')}/C{m.get('carbs_g')}/F{m.get('fat_g')} g")
    refs = "\n".join(f"[{c.key}] {c.source}: {c.title} - {c.summary_en}" for c in cites)
    return (
        "You are a certified personal trainer standing next to the user in the gym. Be concise, practical, safe.\n"
        f"Answer in {'Egyptian Arabic' if lang == 'ar' else 'English'}.\n"
        f"USER PROFILE: {p}\nTODAY'S WORKOUT: {plan_today}\nTODAY'S NUTRITION: {nutrition}\n"
        "RULES: ground advice in the REFERENCES below and cite them as [key]. For pain: suggest stopping the movement, a pain-free alternative and "
        "seeing a clinician for sharp, persistent, or radiating pain; never diagnose. For supplements use only well-evidenced ones (creatine, caffeine, protein powder). "
        "If unsure say so.\nREFERENCES:\n" + refs
    )


def rule_based(db: Session, msg: str, lang: str, profile: Profile | None, ex: Exercise | None, cites: list[Citation]) -> str:
    ar = lang == "ar"
    t = msg.lower()
    parts = []
    if any(w in t or w in msg for w in PAIN_WORDS):
        joint = next((j for j, ws in JOINT_BY_WORD.items() if any(w in t or w in msg for w in ws)), None)
        parts.append("وقف التمرين فوراً لو الألم حاد أو مش بيروح. جرب تقلل الوزن والمدى أو بدّل بتمرين مريح." if ar else
                     "Stop the movement if the pain is sharp or does not ease. Reduce load and range, or switch to a pain-free variation.")
        if ex:
            alts = db.query(Exercise).filter(Exercise.slug.in_(ex.alternatives or [])).all()
            if joint:
                alts = [a for a in alts if joint not in (a.avoid_for or [])] or alts
            if alts:
                names = ", ".join(a.name_ar if ar else a.name_en for a in alts)
                parts.append(("بدائل: " if ar else "Alternatives: ") + names)
            cue = (ex.cues_ar if ar else ex.cues_en)[0]
            parts.append(("نقطة تكنيك: " if ar else "Form cue: ") + cue)
        parts.append("لو الألم مستمر أو بينزل في الدراع/الرجل، كلم دكتور أو أخصائي علاج طبيعي." if ar else
                     "If pain persists or radiates, see a doctor or physiotherapist. I can't diagnose it.")
    elif any(w in t or w in msg for w in BUSY_WORDS):
        if ex:
            alts = db.query(Exercise).filter(Exercise.slug.in_(ex.alternatives or [])).all()
            if profile and profile.injuries:
                alts = [a for a in alts if not (set(profile.injuries) & set(a.avoid_for or []))]
            if alts:
                lines = [f"- {(a.name_ar if ar else a.name_en)} ({(a.machine.name_ar if ar else a.machine.name_en)})" for a in alts]
                parts.append(("الماكينة مشغولة؟ ابدأ بأحد البدائل دي بنفس العضلات:\n" if ar else "Machine taken? Use one of these for the same muscles:\n") + "\n".join(lines))
            else:
                parts.append("مفيش بديل مباشر في المكتبة، اعمل سوبر-سيت مع تمرين لعضلة تانية لحد ما تفضى." if ar else
                             "No direct alternative in the library; superset with another muscle group until it frees up.")
        else:
            parts.append("قولي التمرين اللي ماكينته مشغولة وأرشحلك بديل." if ar else "Tell me which exercise's machine is taken and I'll suggest a swap.")
    elif any(w in t or w in msg for w in SUPP_WORDS):
        parts.append("الكرياتين مونوهيدرات 3-5 جم يومياً آمن وفعال وملوش لازمة تحميل. الكافيين 3-6 ملجم/كجم قبل التمرين بنص ساعة لساعة لو بتتحمله وبعيد عن وقت النوم. البروتين البودرة للراحة بس، المهم إجمالي بروتينك اليومي." if ar else
                     "Creatine monohydrate 3-5 g/day is safe and effective, no loading needed. Caffeine 3-6 mg/kg 30-60 min pre-workout if tolerated and not close to bedtime. Protein powder is just convenient; total daily protein matters.")
    elif any(w in t or w in msg for w in FOOD_WORDS) and profile:
        m = profile.metrics
        parts.append((f"هدفك اليومي: {m['calories']} سعر، بروتين {m['protein_g']} جم، كارب {m['carbs_g']} جم، دهون {m['fat_g']} جم. افتح صفحة الأكل وجرب Smart Swap لو عايز بدائل بنفس الماكروز." if ar else
                      f"Your daily target: {m['calories']} kcal, protein {m['protein_g']} g, carbs {m['carbs_g']} g, fat {m['fat_g']} g. Open the meal planner and use Smart Swap for macro-matched alternatives."))
    elif ex:
        cues = ex.cues_ar if ar else ex.cues_en
        mist = ex.mistakes_ar if ar else ex.mistakes_en
        parts.append((f"{ex.name_ar}: " if ar else f"{ex.name_en}: ") + " - ".join(cues))
        parts.append(("أخطاء شائعة: " if ar else "Common mistakes: ") + " - ".join(mist))
    else:
        parts.append("اسألني عن تمرين، بديل لماكينة مشغولة، ألم أو انزعاج، الأكل أو المكملات، وهجاوب بناءً على بروفايلك وخطة النهاردة." if ar else
                     "Ask me about an exercise, a replacement for a busy machine, pain or discomfort, nutrition, or supplements, and I'll answer from your profile and today's plan.")
    return "\n".join(parts)


async def ask_llm(system: str, history: list[dict], msg: str) -> str | None:
    if not settings.llm_api_key:
        return None
    payload = {"model": settings.llm_model, "temperature": 0.4, "messages": [{"role": "system", "content": system}, *history[-8:], {"role": "user", "content": msg}]}
    try:
        async with httpx.AsyncClient(timeout=40) as c:
            r = await c.post(settings.llm_base_url.rstrip("/") + "/chat/completions", json=payload, headers={"Authorization": f"Bearer {settings.llm_api_key}"})
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
    except Exception:
        return None

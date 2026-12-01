import io
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Exercise, Plan, User
from ..security import current_user
from .nutrition import get_or_create_day

router = APIRouter(prefix="/export-pdf", tags=["export-pdf"])
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


@router.get("")
def export_pdf(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """English PDF (built-in fonts). For Arabic, use the in-app Print view (browser print-to-PDF)."""
    plan = db.query(Plan).filter_by(user_id=user.id).first()
    if not plan or not user.profile:
        return Response("Complete onboarding first", status_code=409)
    exmap = {e.slug: e for e in db.query(Exercise).all()}
    st = getSampleStyleSheet()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    p, m = user.profile, user.profile.metrics
    el = [Paragraph("AI Gym &amp; Muscle Building Advisor - Full Program", st["Title"]),
          Paragraph(f"Goal: {p.goal} | Level: {p.experience} | {p.days_per_week} days/week | Target: {m['calories']} kcal, P {m['protein_g']} g / C {m['carbs_g']} g / F {m['fat_g']} g", st["Normal"]),
          Spacer(1, 10)]
    for i, d in enumerate(DAYS):
        pd = plan.data["days"][str(i)]
        el.append(Paragraph(f"{d}: {pd['type'].replace('_', ' ').title()}", st["Heading2"]))
        if pd["type"] == "rest":
            el.append(Paragraph("Rest day. Walk 20-30 min, sleep 7-9 h.", st["Normal"])); continue
        rows = [["Exercise", "Machine", "Sets x Reps", "RIR", "Rest"]]
        for x in pd["exercises"]:
            e = exmap[x["exercise_slug"]]
            rows.append([e.name_en, e.machine.name_en, f"{x['sets']} x {x['reps']}", str(x["rir"]), f"{x['rest_sec']}s"])
        t = Table(rows, repeatRows=1, colWidths=[170, 150, 70, 35, 40])
        t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111827")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                               ("GRID", (0, 0), (-1, -1), 0.3, colors.grey), ("FONTSIZE", (0, 0), (-1, -1), 8)]))
        el += [t, Spacer(1, 6)]
    el.append(Paragraph("Daily meal plan (today's sample)", st["Heading2"]))
    day = get_or_create_day(db, user, date.today()).data
    rows = [["Meal", "Food", "Grams", "kcal", "P", "C", "F"]]
    for meal in day["meals"]:
        for it in meal["items"]:
            rows.append([meal["meal"].replace("_", " ").title(), it["name_en"], str(it["grams"]), str(it["kcal"]), str(it["protein"]), str(it["carbs"]), str(it["fat"])])
    t = Table(rows, repeatRows=1)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111827")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("GRID", (0, 0), (-1, -1), 0.3, colors.grey), ("FONTSIZE", (0, 0), (-1, -1), 8)]))
    el += [t, Spacer(1, 8), Paragraph("Sources: NSCA, ACSM, PubMed/JSCR, USDA FoodData Central, Examine.com, wger. This is educational guidance, not medical advice.", st["Italic"])]
    doc.build(el)
    return Response(buf.getvalue(), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=gym-program.pdf"})

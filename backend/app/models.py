from datetime import date, datetime

from sqlalchemy import JSON, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    name: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    profile: Mapped["Profile"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")


class Profile(Base):
    __tablename__ = "profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    age: Mapped[int] = mapped_column(Integer)
    gender: Mapped[str] = mapped_column(String(10))  # male | female
    height_cm: Mapped[float] = mapped_column(Float)
    weight_kg: Mapped[float] = mapped_column(Float)
    body_fat_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    experience: Mapped[str] = mapped_column(String(20))  # beginner | intermediate | advanced
    days_per_week: Mapped[int] = mapped_column(Integer)
    program: Mapped[str] = mapped_column(String(30), default="upper_lower_4")  # full_body_3 | ppl_3 | upper_lower_4 | ppl_6 | arnold_6
    injuries: Mapped[list] = mapped_column(JSON, default=list)  # tags: shoulder, knee, lower_back, elbow, wrist
    goal: Mapped[str] = mapped_column(String(20))  # bulk | cut | recomp
    metrics: Mapped[dict] = mapped_column(JSON, default=dict)  # bmr, tdee, calories, macros
    user: Mapped[User] = relationship(back_populates="profile")


class Plan(Base):
    __tablename__ = "plans"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    data: Mapped[dict] = mapped_column(JSON)  # {"days": {"0": {...}, ...}}
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Machine(Base):
    __tablename__ = "machines"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    name_en: Mapped[str] = mapped_column(String(120))
    name_ar: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(30))  # machine | cable | barbell | dumbbell | smith | bodyweight
    setup_en: Mapped[str] = mapped_column(Text)
    setup_ar: Mapped[str] = mapped_column(Text)


class Exercise(Base):
    __tablename__ = "exercises"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    machine_slug: Mapped[str] = mapped_column(String(60), ForeignKey("machines.slug"))
    name_en: Mapped[str] = mapped_column(String(120))
    name_ar: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(20))  # push | pull | legs | core
    pattern: Mapped[str] = mapped_column(String(20))  # drives the 3D animation
    primary_muscles: Mapped[list] = mapped_column(JSON)
    secondary_muscles: Mapped[list] = mapped_column(JSON)
    avoid_for: Mapped[list] = mapped_column(JSON, default=list)
    alternatives: Mapped[list] = mapped_column(JSON, default=list)
    cues_en: Mapped[list] = mapped_column(JSON)
    cues_ar: Mapped[list] = mapped_column(JSON)
    mistakes_en: Mapped[list] = mapped_column(JSON)
    mistakes_ar: Mapped[list] = mapped_column(JSON)
    citation_key: Mapped[str] = mapped_column(String(40))
    wger_category: Mapped[str] = mapped_column(String(40), default="")
    machine = relationship("Machine", lazy="joined")


class ExerciseVideo(Base):
    """A real human demonstration video for an exercise. Never rehosted: we store metadata and link/embed the original."""
    __tablename__ = "exercise_videos"
    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_slug: Mapped[str] = mapped_column(String(60), index=True)
    provider: Mapped[str] = mapped_column(String(20), default="youtube")
    video_id: Mapped[str] = mapped_column(String(40))
    url: Mapped[str] = mapped_column(String(300))
    title: Mapped[str] = mapped_column(String(300))
    channel: Mapped[str] = mapped_column(String(160))
    thumbnail_url: Mapped[str] = mapped_column(String(300))
    embeddable: Mapped[bool] = mapped_column(default=True)
    origin: Mapped[str] = mapped_column(String(20), default="curated")  # curated | youtube_api
    verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    __table_args__ = (UniqueConstraint("exercise_slug", "video_id"),)


class Citation(Base):
    __tablename__ = "citations"
    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    source: Mapped[str] = mapped_column(String(40))  # NSCA | ACSM | PubMed | JSCR | USDA | Examine | Wger
    title: Mapped[str] = mapped_column(Text)
    authors: Mapped[str] = mapped_column(String(255), default="")
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    journal: Mapped[str] = mapped_column(String(160), default="")
    url: Mapped[str] = mapped_column(String(400))
    summary_en: Mapped[str] = mapped_column(Text)
    summary_ar: Mapped[str] = mapped_column(Text)
    keywords: Mapped[str] = mapped_column(Text, default="")


class Food(Base):
    __tablename__ = "foods"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    name_en: Mapped[str] = mapped_column(String(120))
    name_ar: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(20))  # protein | carb | fat | veg | fruit
    kcal: Mapped[float] = mapped_column(Float)  # per 100 g
    protein: Mapped[float] = mapped_column(Float)
    carbs: Mapped[float] = mapped_column(Float)
    fat: Mapped[float] = mapped_column(Float)
    fiber: Mapped[float] = mapped_column(Float, default=0)
    micro_note: Mapped[str] = mapped_column(String(200), default="")
    prep_en: Mapped[str] = mapped_column(String(200), default="")
    prep_ar: Mapped[str] = mapped_column(String(200), default="")


class WorkoutLog(Base):
    __tablename__ = "workout_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    day: Mapped[date] = mapped_column(Date, index=True)
    exercise_slug: Mapped[str] = mapped_column(String(60), index=True)
    set_no: Mapped[int] = mapped_column(Integer)
    weight_kg: Mapped[float] = mapped_column(Float)
    reps: Mapped[int] = mapped_column(Integer)
    rir: Mapped[int | None] = mapped_column(Integer, nullable=True)


class WeightLog(Base):
    __tablename__ = "weight_logs"
    __table_args__ = (UniqueConstraint("user_id", "day"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    day: Mapped[date] = mapped_column(Date)
    weight_kg: Mapped[float] = mapped_column(Float)


class MealPlanDay(Base):
    __tablename__ = "meal_plan_days"
    __table_args__ = (UniqueConstraint("user_id", "day"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    day: Mapped[date] = mapped_column(Date)
    data: Mapped[dict] = mapped_column(JSON)


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    role: Mapped[str] = mapped_column(String(10))
    content: Mapped[str] = mapped_column(Text)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class PasswordReset(Base):
    """One-time 6-digit code sent by email. Only a hash is stored."""
    __tablename__ = "password_resets"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    used: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

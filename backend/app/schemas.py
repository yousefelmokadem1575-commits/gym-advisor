from datetime import date
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ProfileIn(BaseModel):
    age: int = Field(ge=14, le=90)
    gender: Literal["male", "female"]
    height_cm: float = Field(ge=120, le=230)
    weight_kg: float = Field(ge=35, le=250)
    body_fat_pct: float | None = Field(default=None, ge=3, le=60)
    experience: Literal["beginner", "intermediate", "advanced"]
    program: Literal["full_body_3", "ppl_3", "upper_lower_4", "ppl_6", "arnold_6"] | None = None
    days_per_week: int = Field(default=4, ge=2, le=6)
    injuries: list[Literal["shoulder", "knee", "lower_back", "elbow", "wrist"]] = []
    goal: Literal["bulk", "cut", "recomp"]


class WeightIn(BaseModel):
    day: date | None = None
    weight_kg: float = Field(ge=35, le=250)


class SetLogIn(BaseModel):
    day: date
    exercise_slug: str
    set_no: int = Field(ge=1, le=20)
    weight_kg: float = Field(ge=0, le=1000)
    reps: int = Field(ge=1, le=100)
    rir: int | None = Field(default=None, ge=0, le=10)


class SwapIn(BaseModel):
    day: date
    meal: str
    item_index: int
    replacement_slug: str


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    lang: Literal["en", "ar"] = "en"
    day: date | None = None
    exercise_slug: str | None = None


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    email: EmailStr
    code: str
    new_password: str = Field(min_length=6, max_length=128)

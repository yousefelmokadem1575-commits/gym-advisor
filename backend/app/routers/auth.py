import hashlib, hmac, logging, secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..config import settings
from ..mailer import send_reset_code
from ..models import PasswordReset, User
from ..schemas import ForgotIn, LoginIn, ResetIn, RegisterIn, TokenOut
from ..security import create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter_by(email=email).first():
        raise HTTPException(409, "Email already registered")
    user = User(email=email, password_hash=hash_password(body.password), name=body.name)
    db.add(user); db.commit(); db.refresh(user)
    return TokenOut(access_token=create_token(user.id))


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return TokenOut(access_token=create_token(user.id))


@router.get("/me")
def me(user: User = Depends(current_user)):
    return {"id": user.id, "email": user.email, "name": user.name, "has_profile": user.profile is not None}


log = logging.getLogger("gym.auth")
MAX_ATTEMPTS = 5


def _hash_code(email: str, code: str) -> str:
    return hmac.new(settings.jwt_secret.encode(), f"{email}:{code}".encode(), hashlib.sha256).hexdigest()


@router.post("/forgot")
def forgot(body: ForgotIn, db: Session = Depends(get_db)):
    """Always answers the same way so nobody can use it to find out which emails are registered."""
    email = body.email.lower()
    out: dict = {"ok": True}
    user = db.query(User).filter_by(email=email).first()
    if user:
        recent = db.query(PasswordReset).filter(PasswordReset.user_id == user.id, PasswordReset.created_at > datetime.utcnow() - timedelta(seconds=45)).first()
        if not recent:
            code = f"{secrets.randbelow(1_000_000):06d}"
            db.query(PasswordReset).filter_by(user_id=user.id, used=False).update({"used": True})
            db.add(PasswordReset(user_id=user.id, code_hash=_hash_code(email, code),
                                 expires_at=datetime.utcnow() + timedelta(minutes=settings.reset_code_minutes)))
            db.commit()
            sent = send_reset_code(email, user.name, code, settings.reset_code_minutes)
            if not sent and settings.dev_show_reset_code:
                out["dev_code"] = code  # development only
    return out


@router.post("/reset")
def reset(body: ResetIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    bad = HTTPException(400, "Invalid or expired code")
    user = db.query(User).filter_by(email=email).first()
    if not user:
        raise bad
    row = (db.query(PasswordReset).filter_by(user_id=user.id, used=False)
           .order_by(PasswordReset.id.desc()).first())
    if not row or row.expires_at < datetime.utcnow() or row.attempts >= MAX_ATTEMPTS:
        raise bad
    row.attempts += 1
    if not hmac.compare_digest(row.code_hash, _hash_code(email, body.code.strip())):
        db.commit()
        raise bad
    row.used = True
    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"ok": True}

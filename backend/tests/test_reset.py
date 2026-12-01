import os, tempfile, uuid

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.gettempdir()}/gym_test_{uuid.uuid4().hex}.db"

from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402

settings.dev_show_reset_code = True
settings.smtp_host = ""


def test_forgot_and_reset_flow():
    with TestClient(app) as c:
        em = f"{uuid.uuid4().hex[:8]}@example.com"
        assert c.post("/auth/register", json={"email": em, "password": "oldpass1", "name": "T"}).status_code == 200
        r = c.post("/auth/forgot", json={"email": em}).json()
        code = r["dev_code"]
        assert c.post("/auth/reset", json={"email": em, "code": "000000" if code != "000000" else "111111", "new_password": "newpass1"}).status_code == 400
        assert c.post("/auth/reset", json={"email": em, "code": code, "new_password": "newpass1"}).status_code == 200
        assert c.post("/auth/reset", json={"email": em, "code": code, "new_password": "other123"}).status_code == 400  # one use
        assert c.post("/auth/login", json={"email": em, "password": "oldpass1"}).status_code == 401
        assert c.post("/auth/login", json={"email": em, "password": "newpass1"}).status_code == 200


def test_unknown_email_looks_the_same():
    with TestClient(app) as c:
        r = c.post("/auth/forgot", json={"email": "nobody@example.com"})
        assert r.status_code == 200 and r.json() == {"ok": True}


def test_wrong_codes_lock_after_five():
    with TestClient(app) as c:
        em = f"{uuid.uuid4().hex[:8]}@example.com"
        c.post("/auth/register", json={"email": em, "password": "oldpass1"})
        code = c.post("/auth/forgot", json={"email": em}).json()["dev_code"]
        wrong = "999999" if code != "999999" else "888888"
        for _ in range(5):
            c.post("/auth/reset", json={"email": em, "code": wrong, "new_password": "newpass1"})
        assert c.post("/auth/reset", json={"email": em, "code": code, "new_password": "newpass1"}).status_code == 400

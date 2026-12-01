import os, tempfile, uuid

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.gettempdir()}/gym_test_{uuid.uuid4().hex}.db"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

PROFILE = {"age": 24, "gender": "male", "height_cm": 178, "weight_kg": 76, "experience": "intermediate", "program": "ppl_6", "days_per_week": 6, "injuries": [], "goal": "bulk"}


def _auth(c):
    r = c.post("/auth/register", json={"email": f"{uuid.uuid4().hex[:8]}@example.com", "password": "secret12", "name": "T"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_protected_endpoints_need_a_token():
    with TestClient(app) as c:
        assert c.get("/profile").status_code in (401, 403)
        assert c.get("/workouts/today").status_code in (401, 403)


def test_profile_today_and_week():
    with TestClient(app) as c:
        h = _auth(c)
        assert c.put("/profile", json=PROFILE, headers=h).status_code == 200
        today = c.get("/workouts/today", headers=h).json()
        assert "exercises" in today and "is_rest" in today
        assert len(c.get("/workouts/week", headers=h).json()) == 7


def test_minor_gets_maintenance_not_deficit_or_surplus():
    with TestClient(app) as c:
        h = _auth(c)
        m = c.put("/profile", json={**PROFILE, "age": 16, "goal": "cut"}, headers=h).json()["metrics"]
        assert m["minor"] is True and m["calories"] == m["tdee"]
        adult = c.put("/profile", json={**PROFILE, "age": 24, "goal": "cut"}, headers=h).json()["metrics"]
        assert adult["minor"] is False and adult["calories"] < adult["tdee"]


def test_exercise_videos_are_real_records_with_sources():
    with TestClient(app) as c:
        vids = c.get("/exercises/bench-press/videos").json()
        assert vids and vids[0]["url"].startswith("https://www.youtube.com/watch?v=")
        assert vids[0]["channel"] and vids[0]["title"] and vids[0]["thumbnail_url"].startswith("https://i.ytimg.com/")
        assert c.get("/exercises/not-a-real-exercise/videos").status_code == 404


def test_youtube_refresh_is_503_without_key():
    with TestClient(app) as c:
        h = _auth(c)
        assert c.post("/exercises/bench-press/videos/refresh", headers=h).status_code == 503

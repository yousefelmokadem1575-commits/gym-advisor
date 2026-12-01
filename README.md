---
title: Gym Advisor
emoji: 🏋️
sdk: docker
app_port: 7860
pinned: false
---

# AI Gym & Muscle Building Advisor — v4

Full-stack bodybuilding and nutrition advisor (React + TypeScript + Tailwind, FastAPI, SQLAlchemy). Arabic RTL / English LTR,
five selectable programs, a daily "Your workout today" dashboard, an exercise studio with real demonstration videos,
macro-matched meals, progress tracking, a printable program and a context-aware coach.

## What changed in v4

**New look: black steel, signal red, hexagon light.** The palette comes from the four gym photos (black ceiling and
walls, red steel trusses and rails, white hexagon ceiling lights). The brief said Volt lime on obsidian, but the photos
are red and black, so red won; lime is gone. Obsidian `#060607`, brand red `#E8232A`, hot red `#FF4A2A`, ember `#FF7A1A`,
amber `#FFB020`, silver `#CBD5E1`. All primary buttons are red with white text. The hexagon is the logo shape and a faint
hex grid sits behind every page. Colours live in `frontend/tailwind.config.js` and `frontend/src/lib/theme.ts`.

**The gym's own photos** are used on the login page (hexagon-light photo behind the form, leg-press photo as video
poster) and on the dashboard hero (wide gym view on training days, stairs and dumbbell rack on rest days). Files are in
`frontend/public/img/gym/`.

**Real exercise videos.** The studio opens on a "Real video" tab. 21 of 21 exercises have a video row in the database
(`exercise_videos`: provider, video id, url, title, channel, thumbnail, embeddable, origin, verified_at). They are
YouTube videos by third-party creators, embedded with the official player (youtube-nocookie, loaded only after the user
taps play). Nothing is downloaded or rehosted. If a video cannot be embedded, the studio shows its thumbnail and a
"Watch on YouTube" button. If an exercise has no video, it says so instead of showing a broken player.
- Curated list: `backend/app/video_data.py`. Each was checked with YouTube's oEmbed endpoint on 2026-11-30 (200 = exists
  and embedding allowed). Re-check any time: `python -m app.verify_videos` (failed ones flip to "watch on YouTube").
- Optional: set `YOUTUBE_API_KEY` in `backend/.env` and `POST /exercises/{slug}/videos/refresh` adds more candidates
  through the YouTube Data API (embeddable only). The key stays on the server.
- Videos were chosen from search titles and channel names. Someone should watch each once before launch: the check proves
  the video is available and embeddable, not that every rep is textbook.

**Daily dashboard** now reads "Your workout today" with the long date, workout name ("PUSH DAY"), training day number,
target muscles, exercises, working sets, minutes, completion bar and Start workout. A rest day shows "Rest & recovery day"
with light-activity advice.

**Exercise studio**: previous / next exercise buttons, video / photo / 3D tabs, set logging, rest timer.

**Under 18**: targets are maintenance-level and balanced, never a deficit or a bulk, with a visible note.

**Tests**: `cd backend && pip install -r requirements-dev.txt && pytest` (auth guard, profile, week plan, minors, videos).

## Earlier versions (v3)

Sidebar shell on desktop and bottom tab bar on mobile, page titles with a one-line purpose, a panel header on each
card, 17 real training photos in `frontend/public/img/ex/`, the 3D trainer as a second view, five programs:

| Program | Days | Source |
|---|---|---|
| 3 days · Full body | 3 | ACSM 2009 |
| 3 days · Push/Pull/Legs | 3 | ACSM 2009 |
| 4 days · Upper/Lower | 4 | Schoenfeld 2016 |
| 6 days · Push/Pull/Legs | 6 | Schoenfeld 2017 |
| 6 days · Arnold split (chest+back / shoulders+arms / legs) | 6 | Muscle & Fitness, BarBend |

The program owns the number of training days, so the two can never disagree (`backend/app/services/planner.py`).

## Run it locally (two terminals)
No Docker or PostgreSQL is needed: with no `DATABASE_URL` the backend uses a local SQLite file.

**Terminal 1: backend** (Python 3.10+)
```
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # Windows: copy .env.example .env
uvicorn app.main:app --reload --port 8000
```
Check http://localhost:8000/health shows `{"status":"ok"}`. It auto-seeds on first start.

**Terminal 2: frontend** (Node 18+)
```
cd frontend
cp .env.example .env                                   # Windows: copy .env.example .env
npm install
npm run dev
```
Open http://localhost:5173 only. In development Vite forwards the API calls to the backend on port 8000
(`frontend/vite.config.ts`), so keep `VITE_API_URL` empty. If the backend is not running the app says
"Cannot reach the server" with a Retry button. Optional PostgreSQL: `docker compose up -d`, then set `DATABASE_URL` in `backend/.env`.

## Replacing the photos and the login video
- Gym photos: `frontend/public/img/gym/{overview,stairs,legpress,hexagon}.jpg`.
- Exercise photo: drop a file at `frontend/public/img/ex/<exercise-slug>.jpg` and add the slug to `EX_IMAGE` in
  `frontend/src/lib/theme.ts`. Slugs are in `backend/app/seed_data.py`.
- Login video: `frontend/public/video/gym-bg.mp4` (any mp4, muted loop, keep it under ~3 MB).
- Exercise video: edit `backend/app/video_data.py`, then `python -m app.seed` and `python -m app.verify_videos`.

## Sources for the visuals
- Gym photos: supplied by the gym owner.
- Exercise photos and old background video: Pexels (Pexels licence, free for commercial use, no attribution required).
- Login video: Mixkit, clip 52091 "man doing barbell overhead press in a dark gym" (Mixkit free licence).
- Exercise demonstration videos: YouTube, embedded from their creators (see `video_data.py` for channel and title).

## Honest notes
- **Check the licences before you sell this.** The embedded YouTube videos belong to their creators; embedding through the
  official player is allowed by YouTube's terms, but if you want your own branded content, film your own.
- **No migration tool yet.** Tables are created with `create_all` and `main.py` adds the few columns added since v2.
  Add Alembic before the schema changes again.
- **Photos are illustrative.** They show the right movement and machine, but they are not filmed in your gym.
- **The 3D trainer is a procedural figure**, kept as a view next to the video and photo.
- **Food values** are rounded per-100 g figures consistent with USDA FoodData Central. Use `USDA_API_KEY` for live lookups.
- **The AI coach** needs `LLM_API_KEY`; without it a rule-based coach answers from your saved data and the citations table.
- **The Arnold split here is a 6-day simplification** of Arnold's original double split.
- Citations are real papers and articles; links were checked when written but PubMed links are title searches.
- Not done in v4: a standalone wger import, and a full-screen "guided workout" mode beyond the studio with its
  previous / next buttons.

## Password reset by email code (v6)
Login page: "Forgot your password?" sends a 6-digit code (valid 15 min, max 5 tries, one use) and then sets a new password.
Production: fill SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD / SMTP_FROM in `backend/.env` (see `.env.example`).
Development without SMTP: the code is printed in the backend log; set DEV_SHOW_RESET_CODE=true to also show it on the page (never in production).

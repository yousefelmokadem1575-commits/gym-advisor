"""Curated demonstration videos. Every row was found by title search and checked against YouTube's oEmbed endpoint on
2026-11-30 (HTTP 200 = the video exists and the owner allows embedding). Titles/channels below are the oEmbed values.
Run `python -m app.verify_videos` to re-check them any time; rows that fail are flipped to "watch on YouTube" automatically.
A person should still watch each clip once before launch; the check proves availability, not that the form is perfect."""
VERIFIED_ON = "2026-11-30"

# exercise slug -> (video_id, title, channel)
CURATED = {
    "bench-press": ("gRVjAtPip0Y", "How to Perform Bench Press - Tutorial & Proper Form", "Buff Dudes"),
    "incline-smith-press": ("lcq7YgxPVBA", "The Best Way to do Incline Smith Machine Chest Press", "TylerPath"),
    "cable-fly": ("mFJj1Z4-jF8", "Cable Crossovers: Proper Form for a Stronger Chest", "Mark Ottobre"),
    "shoulder-press-machine": ("7ijGii2c02o", "Exercise Tutorial - Machine Shoulder Press", "The Muscle Mentors"),
    "lateral-raise": ("WAV23unwBxY", "Dumbbell Lateral Raise | Exercise Tutorial", "Chris Gates Fitness"),
    "triceps-pushdown": ("vB5OHsJ3EME", "How To: Rope Push-Down", "ScottHermanFitness"),
    "overhead-triceps-extension": ("tPIWaCKWFF8", "How to do Cable Overhead Tricep Extensions", "TylerPath"),
    "lat-pulldown": ("z-lxcsIN4T4", "How to do Lat Pulldowns (The right way)", "Davis Diley"),
    "seated-cable-row": ("xQNrFHEMhI4", "Seated Cable Row | Exercise Guide", "Bodybuilding.com"),
    "chest-supported-row": ("9p4-Xa_8MCw", "Chest Supported Row - the correct way", "Paul Oneid"),
    "face-pull": ("V8dZ3pyiCBo", "Face Pulls | How To Perform Them Properly", "KAGED"),
    "barbell-curl": ("kwG2ipFRgfo", "How to Do a Barbell Curl | Arm Workout", "Howcast"),
    "hammer-curl": ("CFBZ4jN1CMI", "How to do a Dumbbell Hammer Curl", "National Academy of Sports Medicine (NASM)"),
    "back-squat": ("-bJIpOq-LWk", "How to do a Barbell Back Squat", "National Academy of Sports Medicine (NASM)"),
    "leg-press": ("q4W4_VJbKW0", "How To Do A 45 Degree Leg Press", "PureGym"),
    "leg-extension": ("xd9m2S_Rw4s", "Leg Extension Machine Tutorial", "Morgan, M.S., CPT, WFS, FNS"),
    "romanian-deadlift": ("2SHsk9AzdjA", "How to Perform Romanian Deadlift - Hamstring Leg Exercise", "Buff Dudes"),
    "leg-curl": ("t9sTSr-JYSs", "Beginner's Guide: Seated Leg Curl", "SilverSneakers"),
    "hip-thrust": ("pBH7pKHn-dI", "How to Perform Barbell Hip Thrusts | Glutes Exercise Tutorial", "Buff Dudes Workouts"),
    "standing-calf-raise": ("9gqP9qy1h0E", "How To: Standing Calf Raise", "Jacob Zemer"),
    "cable-crunch": ("ZF19onaiUyQ", "How to Do Cable Kneeling Crunches with Rope", "Zi workout"),
}

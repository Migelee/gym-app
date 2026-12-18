# IronRank — free gym tracker

A free workout tracker for the web, built for phones. It does what the paid apps (Strong, Hevy, Strength Level, Fitbod) do, minus the AI and the subscription.

**Live:** https://migelee.github.io/gym-app/ (on iPhone: Share → Add to Home Screen to use it as a full-screen app that works offline)

## Features

- **Live workout mode.** A set table (set · previous · weight · reps · ✓) with the last session's numbers shown, warm-up / drop / failure set types, notes, replace / reorder exercises, and auto warm-up sets.
- **Rest timer.** Starts on its own when you tick off a set, with −15 / +15 / skip, a sound and vibration.
- **Workout summary.** Duration, volume, PRs, lift rank-ups and muscle XP gained after every session.
- **Routines and programs.** Save your own routines, or use the built-in Full Body, Push/Pull/Legs, Upper/Lower, 5×5 and Home programs. A "Recommended today" routine is picked from how recovered your muscles are.
- **Strength ranks.** Beginner → Novice → Intermediate → Advanced → Elite for every lift, plus an overall rank across 7 movement patterns, based on bodyweight and sex.
- **Body map with 3 modes:**
  - *Level:* long-term muscle XP. Harder and heavier sets give more XP, and the colors shade in continuously.
  - *Recovery:* how ready each muscle is right now.
  - *This week:* sets per muscle against the 10–20 sets/week target.
- **Progress.** Training calendar, weekly volume charts, per-exercise e1RM charts, rep-range records, strength-standard tables, form cues, achievements and a bodyweight log.
- **Tools.** Plate calculator, 1RM / percentage table, rank simulator and warm-up builder.
- **243 exercises** across barbell, dumbbell, machine, cable, bodyweight, kettlebell, band and cardio.
- **Local accounts.** Username + passcode, stored only in this browser (salted SHA-256). Export / import JSON backups to move between devices.

## Tech

Plain HTML/CSS/JS with no build step and no server. It installs as a PWA (manifest + service worker).

```
index.html            app shell
css/style.css         mobile-first dark theme
js/data/              exercises, strength standards, programs
js/store.js           accounts, storage, all derived stats
js/ui.js              icons, sheets, toasts, exercise picker/detail
js/views/*.js         auth, home, workout, body, progress, profile
js/app.js             router + tab bar
sw.js                 offline cache
```

Run it locally with `python3 -m http.server` and open http://localhost:8000.

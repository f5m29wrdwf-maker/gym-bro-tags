# Gym Bro Tags 💪

A free, open-source workout app for iPhone (installed from Safari to your Home Screen), with a
savage 2D cartoon gym-bro coach, **Gym Bro Tags**, who flexes, roasts you, and demos exercises.

## What it does

- **Exercise library:** 950+ exercises (gym + bodyweight + cardio + mobility), searchable by muscle and equipment.
- **69 exercises with animated form demos:** tap ▶ and a full-screen demo pops up. Tags performs the move while coaching you through tips, steps and mistakes (tap his bubble for the next one). Close with ✕ or a swipe up or down. Exercises without an animation show start and finish photos (Free Exercise DB) while Tags walks you through each step.
- **Optional private photo packs:** you can load your own photo pack for Tags (and a partner pack for a cheering sidekick) from the Me tab. Packs are stored only on your phone and are never part of this repo.
- **Plans built for an athletic look:** 4-Day Athletic Split, 3-Day Full Body, or 3-Day Bodyweight, about 45 min each.
  Switch programs any time, reshuffle exercises, or edit any day (swap, add, remove, reorder, sets × reps).
- **Focus workouts:** abs only, arms, legs, chest, back, shoulders, full body, Quick 20, in gym or bodyweight mode. Quick (4 random exercises, 15–20 min) or Full (~45 min), avoiding what you did last time.
- **Burner:** an optional 1-minute as-many-reps-as-possible finisher at the end of plan days and Full focus workouts, with its own "last burner" to beat.
- **Look ahead:** tap a training day to see each exercise with your last numbers and today's suggestion. 🔀 gives one day new exercises without touching the rest of the week.
- **Cardio:** sprint intervals, rower, air bike, Zone 2 incline walk, bodyweight burner, jump rope, kettlebell conditioning.
- **Fast logging:** weight (lb) and reps per set, with **"Last time: 185×8"** and **"Try 190 × 6–8 today"** on every exercise.
- **Swap any exercise** for a similar one, just for today or permanently in your plan.
- **Cut tracker:** calorie and protein targets from your age, height and weight, weigh-ins, trend, and auto-adjusting calories.
- **Progress:** body weight chart, per-lift charts, full workout history.
- **Backup to iCloud Drive:** one tap exports a backup file through the iOS share sheet. Restore from it any time.
- Works offline. All data stays on your phone.

## Install on your iPhone

1. Open the app's link in **Safari**.
2. Tap **Share** (the square with the arrow) → **Add to Home Screen** → **Add**.
3. Open **Tags** from your Home Screen. It runs full-screen like a normal app.

Back up regularly: **Me → Back up to iCloud → Save to Files → iCloud Drive**.

## Development

```bash
npm install
npm run dev      # local dev server
npm test         # logic unit tests
npm run build    # production build in dist/
```

`lab.html` (dev server only) renders any Tags animation frame: `/lab.html?clip=squat&t=0.5`.

### Project layout

- `src/tags/`: the cartoon renderer (`draw2d.js`), skeleton (`avatar.js`), props, the animation engine with IK (`engine.js`), and all clips (`clips.js`)
- `src/data/`: curated core exercises with form cues (`core.js`) and the Free Exercise DB library
- `src/logic/`: plan generator, progression suggestions, nutrition, Tags's quips, backup
- `src/screens/`: the UI (React)

## Deploying (GitHub Pages)

Pushing to `main` runs `.github/workflows/deploy.yml`. One-time setup: in the repo go to
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Credits

- Exercise data: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (public domain, Unlicense)
- Pose math: [three.js](https://threejs.org) (MIT)
- Calorie targets are estimates (Mifflin-St Jeor), not medical advice.

MIT licensed.

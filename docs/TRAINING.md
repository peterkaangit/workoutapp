# How the training plan works

Built for: ~40, ex-rower, strong, tends to overtrain, 4 months off.
The rules are in `src/training/` and covered by tests (`npm test`).

## Strength

- **Full-body sessions.** 2 days a week alternates A / B. 3 days adds C.
  Each session has 3 main lifts (squat or hinge, a push, a pull) and 3
  accessories (shoulder health, arms, core or carry). About 45–55 minutes.
- **Progress is counted in sessions, not dates.** Miss a week and the plan waits.
- **Blocks of 4 weeks:** 3 build weeks, then a deload week (lighter, fewer sets).
- **Block 1 is re-entry:** 2 sets of 12–15, stopping with ~4 reps left. Third
  set comes in week 3, then a deload. Later blocks go 10–12 → 8–10 → 6–8 → deload.
- **Variety:** every new block rotates to different variations of each movement
  (goblet squat → leg press → hack squat → back squat…), and sessions A, B and C
  use different exercises. You can also **Swap** any exercise for another of the
  same pattern if the machine is taken.

### Weight suggestions

- First time on an exercise: a deliberately light guess from your body weight.
- After that it looks at your last performance and how it felt:
  - Hit the top of the rep range and it felt OK → one small step up.
  - Felt **hard** or missed reps → same weight.
  - Marked **hurt** → ~15% lighter, swap it if it still hurts.
  - Deload week → ~15% lighter.
- **Hard cap: never more than +5% per session** (or one smallest increment if
  that's under 10%). This is the anti-ex-rower rule.

### Overtraining guards

- Check-in before every session. **Achy joint** = easy day: one set fewer, ~10% lighter.
- More than 14 days since the last session = automatic easy day.
- Session effort of 8+/10 triggers a warning to back off next time.

## Conditioning

Three ladders, each starting easy:

- **Run:** walk-run intervals → continuous easy runs → strides and tempo.
  Running is hardest on joints after a break, so it builds slowest.
- **Bike:** zone 2 rides, with short intervals and later 4×4 min.
- **Row:** steady rate-20 pieces first. You know how to row hard; the plan
  stops you doing it too soon.

The app suggests the next rung only when the last one was completed with effort
7/10 or lower, does each new level twice, and steps back after 3+ weeks off.

Heart rate zones use 208 − 0.7 × age (≈181 for you) unless you set your own max.

## Tracking "is my heart getting fitter?"

- **Resting heart rate** (Body tab): measure on waking. Trending down = good.
- **Average HR** for similar sessions: trending down at the same work = good.
- **Metres per heartbeat** (runs and rows with distance + HR): trending up = good.

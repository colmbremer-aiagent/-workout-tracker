# Workout Tracker: working notes for Claude

Collin's personal fitness tracker. Vite + React, no backend. Vercel deploys `main` to
https://workout-tracker-ten-flax.vercel.app and he uses it from his iPhone home screen.

```
npm run dev
npm test        # parser, stats, storage and upgrade tests
npm run build
```

## Rules

- **This repo is public.** No keys, no personal data. An API key in browser code would be public too,
  which is why logging and the workout suggestion run on the phone with no AI service.
- **His whole history is in localStorage on one phone.** Key names in `src/lib/store.js` are the ones v1
  used. Never rename them or change the shape of stored lifts without a migration and a test for it.
- **Days are local, never `toISOString()`.** v1 used UTC, so evening workouts landed on tomorrow.
- Changes to `main` go live. Use a branch and a pull request.

## Map

- `src/lib/parse.js`: plain text ("leg day", "3x10x45 each hand", "ran 2 miles in 19 min") to entries
- `src/lib/stats.js`: volume, bests, rest days, "usual session", up-next suggestion, when to add weight
- `src/lib/store.js`: storage, v1 migration, backup and restore, 7 daily copies
- `src/screens/`: Today, History, Progress, More

A lift with `done` is a plan in progress; without it, it is finished. "Finish" removes `done`.
`weightMode: "pair"` means weight is per hand, so volume counts it twice.

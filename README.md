# RUC Finance Greenhouse

Practice site for the RUC Finance course (Subject module 4/5, Hillier et al. *Corporate Finance*).

- Organised by lecture, with a short formula recap for each.
- Randomised exercises: new numbers every time, modelled on the course's exercise lists.
- A built-in spreadsheet (values, formulas, PV, FV, PMT, RATE, NPER, NPV, IRR, EXP, LN …) to work in.
- Each answer is checked; common mistakes get a specific explanation, and every exercise has a step-by-step solution.
- Daily goal, streak, mastery level per exercise type, and a Review list of weak spots (unsolved, missed in a test, or not practised for a while).
- Search with Ctrl K or `/`, keyboard shortcuts (press `?`), a formulas side panel, light and dark theme.
- Progress is saved in your browser (localStorage). No account, no cookies, no tracking, no third-party requests (the DM Sans font is self-hosted in `fonts/`). Settings (⚙) can save a backup file and load it on another device.
- Optional leaderboard (`#/leaderboard`): students join with a nickname; 1 point per solved exercise; a monthly board that starts again on the 1st and an all-time board. Backend: Supabase (EU, Frankfurt). Set up with `supabase/leaderboard.sql`, then put the project URL and the publishable key in `js/config.js`. Never put a secret key in the repo.
- Privacy note at `#/privacy`.
- Installable as an app on phones and computers, and works offline after the first visit.

Plain HTML, CSS and JavaScript modules, hosted on GitHub Pages. To run locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

Status: Lectures 1–9 and a mock exam generator are ready.

Unofficial study tool. Always check the official course material on Moodle.

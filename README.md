# My Fitness Journey – Gym Tracker

A private, static personal fitness app. No build step, packages, account, API key, analytics, or cloud backend.

## Run

Serve this folder over HTTP; opening `index.html` directly does not support JavaScript modules reliably.

On Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Open <http://localhost:4173>. Keep the address and port consistent: browser databases belong to an origin.

## GitHub Pages

Upload **the contents of this folder** to the root of your `gymschedule` repository. The root must contain `index.html`, all JavaScript and CSS files, the icon, and manifest. No secrets are needed. In repository **Settings → Pages**, deploy from the `main` branch and `/(root)`.

The expected URL is <https://ramesh2504000.github.io/gymschedule/> after deployment. This deliverable does not push to GitHub or enable Pages automatically.

## Your first session

- The database is seeded once with your supplied profile and machine working loads. It contains no fabricated workout or food history.
- Monday: lower body and core; Wednesday: upper body; Friday: full body and core. All start at 18:30 and budget 60 minutes including rests and cool-down.
- Change days, time, exercise selection, sets, reps and rest in **Workout Planner**. Today's workout follows the current local weekday.
- Start a workout, enter actual sets and reps, assess form/effort, then check each completed set. Changes save locally when you leave a field.
- Exercise checkboxes require actual strength-set values. Finishing a partial workout asks for confirmation. Warm-up counts as a task; recovery days have no artificial completion target.
- The rest timer uses a deadline, not decrementing ticks. Mobile operating systems may pause background scripts; it catches up when resumed. There is no background notification or sound guarantee.
- Edit working loads in **Machine Tracker**. Finishing a workout never silently raises a recommended weight.
- Only review an increase after two suitable completed sessions at the same current load, reaching the top of the saved rep range with controlled form and manageable effort. A rule cannot verify technique or pain: consult staff and choose the smallest appropriate increment yourself.

## Storage and privacy

IndexedDB stores the profile, machines, workout plans, workout/set history, machine-load history, nutrition logs, measurements and optional photos. Data persists across reloads in the same browser and site address. It is not encrypted by the app and does not sync across devices.

**Export a JSON backup regularly in Settings.** Clearing browser data or switching browsers may remove access to your records. Restore validates the entire file before a transaction replaces records; a failed restore leaves the existing database unchanged. Backups include optional progress photos and should be kept private. The restore limit is 25 MB; each photo is limited to 2 MB. Keep photo collections small.

A backup that exceeds the restore limit is explicitly blocked. **Backup without photos** exports all other records with an empty photo collection; keep original images separately. Restoring that smaller backup clears any existing app photo collection.

Body measurements do not silently change the editable profile weight used for nutrition targets. Update that profile weight in Settings as needed. Machine chart entries identify starting loads versus actual workouts; these baseline entries are not past workout performance.

The service worker caches application files for offline visits after an initial successful load over HTTPS or localhost. Database records are not sent over the network. The on-device coach is deterministic and history-aware, **not an external language-model service**. Chat is retained only while this tab is open; workout and nutrition records are persistent.

## Fitness and nutrition boundaries

This is beginner planning guidance, not medical care or a substitute for a gym induction. Confirm equipment setup with Platinum Jubilee Leisure Centre staff. Unassessed machine loads remain blank until chosen with appropriate help. Stop if there is pain or you feel unwell.

Belly and side-waist fat cannot be selectively reduced. At the supplied 69 kg and 182 cm (BMI approximately 20.8), the default emphasis is strength, adequate nutrition and gradual body recomposition, not aggressive dieting.

Protein defaults to 1.6 g/kg, approximately 110 g/day, adjustable in Settings. The initial 2,400 kcal reference is an editable planning estimate, not a prescribed intake or guaranteed fat-loss target. Food macros are estimates: use package labels and consistent cooked/raw portion definitions for accuracy. Meal ideas include eggs, chicken, fish, rice and Tamil/Indian-style vegetables without whey.

## Modules

- `app.js`: navigation, dashboard, workout session logging, planner CRUD, machine tracker, history, coach UI and settings.
- `db.js`: IndexedDB schema, seed, validation, atomic batch writes and backup/restore.
- `exercises.js`: illustrated exercise library, editable initial working-load seeds and three-day plans.
- `coach.js`: history-based answers and conservative progression checks.
- `nutrition.js`: food logs, portion calculations, protein/macronutrients and meal ideas.
- `body.js`: measurements, monthly comparisons and local progress photos.
- `utils.js`: dates, escaping, formatting and accessible SVG charts with data tables.
- `styles.css`: responsive layout and light/dark theme tokens.
- `sw.js`: application-file offline cache.

All seed data is imported once. Current weights are not repeated across workout UI code. Additional integrations can be added behind modules without exposing API keys in the public frontend.

## Validation

Open `tests.html` on the same local server to run 40 dependency-free regression checks for seed data, record validation, progression safeguards, dates, chart accessibility and history-based coaching. These tests do not write to the database.

The app's integration workflows were also exercised in a browser: starting/logging/finishing and reloading a session, daily completion, rest timer, planner CRUD, manual machine updates, nutrition CRUD, body measurements, history editing, backup validation and restore, responsive themes and offline loading.

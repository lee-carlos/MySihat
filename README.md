# MySihat

A 3D biometric wellbeing and fitness companion for university students and communities in Malaysia.
Hackathon MVP, theme: **Community Health & Wellbeing (non-diagnostic service navigation)**.

> MySihat does **not** diagnose illness or injury. Readiness, recovery and nutrition figures are educational estimates.

## Features

- **First-login onboarding** with estimated daily targets, or a one-click Carlos demo
- **Overview:** rotatable 3D body with 11 muscle groups, readiness ring, streaks, activity log, campus service navigation
- **Food & Nutrition:** macros, Malaysia Sugar Guard, and four ways to add food (recommendations, voice, scan, presets / Smart Add)
- **Exercise:** 3D recovery map, set-by-set tracking, rest timer, deload and progression suggestions, overlap warnings, animated movement guides
- **Profile & Goals:** editable biometrics and targets, consistency stats, demo reset

## Run it

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev      # open the address it prints
npm test         # logic tests
npm run build    # production build in dist/
```

## Publish on GitHub Pages

1. Create a new repository and upload everything in this folder, including the hidden `.github` folder.
   With Git:
   ```bash
   git init
   git add .
   git commit -m "MySihat MVP"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/mysihat.git
   git push -u origin main
   ```
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. When "Deploy to GitHub Pages" is green, your site link is shown there.
   If the first run failed because Pages was not enabled yet, choose **Re-run all jobs**.

## How the numbers work

| Item | Rule |
|---|---|
| Readiness | Recovery × 0.50 + Protein completion × 0.30 + Sugar adherence × 0.20. Sugar counts only after food is logged that day. |
| Calories | Mifflin-St Jeor (sex is not collected, so the midpoint constant is used) × activity, ±300 kcal by goal, minimum 1500. No deficit if BMI < 18.5. |
| Protein | 1.2–1.8 g per kg body weight, by goal |
| Recovery | 2–3 base days per muscle, up to 25% longer when protein is low |
| Muscle colours | Green ready, yellow ready tomorrow, red 2+ days, grey untrained |
| Deload | Last session was 3 × 15 or more, and readiness < 85 or a target muscle is not ready: suggest 2 × 12 |

## What is simulated

- Recommendations and "agent" activity are **rule-based**, not a language model. No data is sent to a server by this app.
- Voice Log uses the browser's speech recognition where available (some browsers process audio online) and only knows the foods in `src/data/foods.ts`.
- Live barcode scanning needs a browser with `BarcodeDetector`. Scan items are fictional demo products.
- Nutrition values are rough estimates. "Sugar" is total sugar per item, used as a simple proxy for the free-sugar cap.
- The planned workout is always Back & Biceps; add, remove or swap exercises as needed.
- 3D body and movement animations are simplified illustrations, not anatomical or coaching references.
- Data is stored in `localStorage`, in your browser only.

## Project layout

```
src/
  data/        foods, exercises, muscles, demo seed
  lib/         calculations, shared state, voice parser, tests
  components/  3D body, movement player, add-food popup, UI parts
  pages/       onboarding, overview, food, exercise, profile
```

Built with React, TypeScript, Tailwind CSS, Three.js (@react-three/fiber), Lucide and Vite.

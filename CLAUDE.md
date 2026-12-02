# Hackathon Starter

Prototype for a 2-person vibe-coding mini hackathon. **~45 minutes of build time** (5:25–6:10 PM), then a quick live demo. Judged on: **Best UI/UX**, **Most Technical**, **Closest to Theme**.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file; styles start from `@import "tailwindcss"` in `src/index.css`)
- Deployed on Vercel: every push to `main` auto-deploys to production through the GitHub integration (no GitHub Actions)
- Designs come from Figma / Figma Make (Figma MCP is available in Claude Code)

## Commands

```bash
npm install       # install deps
npm run dev       # dev server at http://localhost:5173
npm run build     # type-check + production build (run before pushing)
npm run preview   # serve the production build locally
```

## Priorities: keep it demo-ready

- The app must always be in a working, demoable state. A broken `main` means a broken live URL.
- Polished UI over extra features: good spacing, type, color, hover/transition states, empty states.
- Mobile-friendly: responsive layouts, check at ~375px width.
- No auth, no database, no backend unless the idea truly needs it. Use **mock data** in local TS files (e.g. `src/data/*.ts`); use `localStorage` if state should persist.
- Stay on-theme: the theme should be obvious within 5 seconds of the demo.
- Prefer a small number of extra dependencies. Add only what saves real time (e.g. an icon lib, an animation lib).
- Keep the scope to one core flow that works end to end, then polish it.

## Git workflow (lightweight)

- Work directly on `main`. No branches, no PRs.
- Commit after every working feature with a short message (e.g. `add results screen`).
- Run `npm run build` before pushing so a type error doesn't break the deploy.
- Always `git pull --rebase` before `git push` (two people push to the same branch).
- Push often so the live Vercel URL stays current.

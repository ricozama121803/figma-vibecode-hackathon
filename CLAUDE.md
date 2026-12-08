# Hackathon Starter

Prototype for a 2-person vibe-coding mini hackathon. **~45 minutes of build time** (5:25–6:10 PM), then a quick live demo. Judged on: **Best UI/UX**, **Most Technical**, **Closest to Theme**.

## Tonight's theme: "Holographic Concert"

- A futuristic live-music platform: hologram performers/singers, volumetric stage visuals, glowing light projections, immersive concert atmosphere, futuristic ticketing/event discovery, and fan interaction (reactions, live voting, setlist requests, virtual merch). Spectacle and energy, believable concert-tech, **not generic SaaS**.
- Product: **HOLOSTAGE**. Landing page at `/` (`src/landing/`, mock data in `src/data/concert.ts`). Palette: near-black `#05030f`, cyan `#5ef2ff`, violet `#a78bfa`, magenta `#ff4fd8`, gold `#ffd36e`. Display font: Unbounded (`font-display`).

### DJ concerts (Supabase + AWS)

- Flow: `/dj` (email/password sign-up via Supabase Auth, `src/dj/DjPage.tsx`) → create a concert (table `public.concerts`: id, code, host_id, title; unique 6-char code; RLS public read, owner-only write) → `/c/:code` room (`src/concert/RoomPage.tsx`). `/concert` = join by code. Data: `src/lib/concerts.ts`, `src/lib/auth.ts`.
- Fake features (holo-pass, posters, encore vote, tickets, made-up artists) were removed on purpose. Don't add mock content back.

### Live rooms (AWS)

- Backend: **API Gateway WebSocket → Lambda (`holostage-concert-ws`) → DynamoDB (`holostage-concert-connections`)**, us-west-2, on my personal AWS account (`personal` profile). Code + scripts: `infra/concert-ws/` (`./deploy.sh`; `STAGE=dev ./deploy.sh` for the dev stack). Lambda env gets the Supabase URL + anon key from `.env.local`.
- Connect `?room&name&seed&device[&token]`. The Lambda checks the concert exists and marks a connection `host` only if the Supabase token's user is the concert's `host_id`, so DJs can't take over each other's rooms. Playlist/song/promo messages from non-hosts get `{type:'denied'}`. Room state (`__state#ROOM`): queue of tracks `{src: spotify|youtube|soundcloud|audio, uri, title, artist}` (Spotify via its public embed page, YouTube via oEmbed / playlist page `ytInitialData`, SoundCloud via oEmbed; no API keys), track index, promos, spotlight, ticker.
- Landing `Live now` (`src/landing/LiveConcerts.tsx`) is a `room=MAIN&device=spectator` connection that receives `{type:'lobby', rooms}` pushes.
- Every device gets a player for the current track's source (`src/concert/player.tsx`: YouTube IFrame API, SoundCloud Widget API, `<audio>`, Spotify iFrame API) following the DJ's track; the DJ's player auto-advances on end. DJ keyboard shortcuts live in `RoomPage.tsx`; the bottom dock (player + reactions + QR) is measured so fixed UI never overlaps. Hologram singer: `src/concert/Hologram3D.tsx` (three.js).

### Landing parallax

- `src/landing/Parallax.tsx` (Motion `useScroll`/`useTransform`) wraps features and the how-it-works tiles; the hero text/stage/lights use page-scroll transforms in `Landing.tsx`. All disabled for reduced motion.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file; styles start from `@import "tailwindcss"` in `src/index.css`)
- Deployed on Vercel: every push to `main` auto-deploys the frontend through the GitHub integration
- GitHub Actions (`.github/workflows/ci.yml`): builds every push/PR; on `main` it also deploys the AWS backend (`infra/concert-ws/deploy.sh`) via OIDC role `holostage-github-deploy`. Keep backend protocol changes backward-compatible (frontend and backend deploy in parallel).
- Designs come from Figma / Figma Make (Figma MCP is available in Claude Code)

## Backend (optional): Supabase

- Only use it if the idea truly needs it (shared data across users, auth, realtime). Otherwise use mock data.
- Client: `src/lib/supabase.ts` exports `supabase` (or `null` if env vars are missing) and `hasBackend`. Always handle `null` with a mock-data fallback so the demo never breaks.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in `.env.local` (local) and in Vercel project env vars (deploys). See `.env.example`.
- Only the anon/publishable key goes in the frontend. **Never** put the service_role/secret key in client code or commit it.
- Enable Row Level Security on every table. For a demo, simple policies are fine (e.g. public read, authenticated insert).
- Auth: prefer email magic link or anonymous sign-in (fastest to demo). Avoid OAuth setup during the hackathon.
- Keep the schema tiny: 1–3 tables.
- Supabase MCP (`.mcp.json`) is scoped to this project: use it to create tables, RLS policies, and seed data via migrations. Log in once via `/mcp`.

## Animations: Motion

- Use **Motion** (`motion` package, import from `motion/react`) for all animations. Don't add GSAP or other animation libraries.
- Keep animations quick and subtle: roughly **150–400ms**, `easeOut` or springs.
- Animate `transform` (x, y, scale, rotate) and `opacity`, not layout properties (width, height, top, left, margin).
- Respect `prefers-reduced-motion`: use `useReducedMotion()` and drop movement (keep a simple fade or nothing).
- When given a Figma frame link with animations, use the Figma MCP's motion context (`get_motion_context`, via the `figma-implement-motion` skill) to match the design's timing and easing.
- Tools: the `/motion` skill and the `motion` MCP server (free docs search) are set up in this repo.

## Hidden style lab (`/lab`)

- `/lab` (not linked anywhere) shows the same login screen in 16 UI styles from our UI/UX playbook, with a switcher bar and a "Copy prompt" button. Code: `src/lab/` (lazy-loaded; style prompts in `src/lab/styles/prompts.ts`).
- It's a reference for picking and prompting a style. Don't import from `src/lab/` into the real app; build the real app from `src/landing/` / `src/App.tsx`. (`/rocket` is another hidden page: the Lottie demo.)
- To add a style: create `src/lab/styles/<Name>.tsx` using `useLoginForm()` from `./shared`, add its prompt, register it in `src/lab/styles/index.ts`.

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

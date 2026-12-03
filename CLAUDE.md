# Hackathon Starter

Prototype for a 2-person vibe-coding mini hackathon. **~45 minutes of build time** (5:25–6:10 PM), then a quick live demo. Judged on: **Best UI/UX**, **Most Technical**, **Closest to Theme**.

## Tonight's theme: "Holographic Concert"

- A futuristic live-music platform: hologram performers/singers, volumetric stage visuals, glowing light projections, immersive concert atmosphere, futuristic ticketing/event discovery, and fan interaction (reactions, live voting, setlist requests, virtual merch). Spectacle and energy, believable concert-tech, **not generic SaaS**.
- Product: **HOLOSTAGE**. Landing page at `/` (`src/landing/`, mock data in `src/data/concert.ts`). Palette: near-black `#05030f`, cyan `#5ef2ff`, violet `#a78bfa`, magenta `#ff4fd8`, gold `#ffd36e`. Display font: Unbounded (`font-display`).

### Holo-pass (Supabase)

- Flow: landing "Claim a holo-pass" button → `/pass` (name + show, `src/pass/PassPage.tsx`) → `/p/:id` shareable poster (`src/pass/PosterPage.tsx`, Web Share API + PNG export via `html-to-image`).
- Table `public.posters` (id, user_id, name, show_id, seat, created_at). RLS: public select; anyone can insert only `name`, `show_id`, `user_id` (seat/id/date are DB defaults). Realtime enabled for the live fan wall. SQL in `supabase/migrations/`.
- Data access in `src/lib/posters.ts` (falls back to localStorage if no backend). Tries anonymous sign-in first, but works even though anonymous auth is currently disabled.
- Every pass gets a **procedural hologram** generated in the browser from the poster id (`src/lib/hologram.ts`: palette, hair, outfit, mic hand, choreography, tempo, glitch timing, "your song" from the setlist, and the poster's liquid background). Same id → same poster. Hidden gallery: `/holograms`.
- Poster style: Wrapped-inspired liquid thermal gradient (mint/lavender/coral/olive + dark core), film grain (`.grain`), heavy italic type (`.wrapped-type`, Archivo). Original, no Spotify branding.
- QR codes always point at the live URL (`src/lib/urls.ts`), so they work from phones even when demoing on localhost.

### Live virtual concert (`/concert`, AWS)

- The landing hero centerpiece is the room QR (`src/landing/RoomQR.tsx`, live count via a `device=spectator` connection that is excluded from the roster). Every device that joins (via a QR or the "Join the live venue" button) appears as a character in the crowd; reactions broadcast to everyone. `src/concert/ConcertPage.tsx`.
- Backend: **AWS API Gateway WebSocket → Lambda (`holostage-concert-ws`) → DynamoDB (`holostage-concert-connections`)**, us-west-2, on my personal AWS account (`personal` profile). Code + deploy script: `infra/concert-ws/` (`./deploy.sh` re-deploys the Lambda). WSS URL is in `src/lib/urls.ts`.
- Messages: client connects with `?name&seed&device`, sends `{type:'hello'}` → server broadcasts `{type:'roster', roster, you}`; `{type:'react', emoji}` → broadcast `{type:'react', from, emoji}`.
- Song control is host-only: `{type:'song', index}` is accepted only from `device=desktop` connections (the venue screen); phones get `{type:'denied'}`. Current song is stored in the table under id `__song` and included in roster messages. Every device gets a Spotify player (`src/concert/spotify.ts`, iFrame API) that follows the host's song; phones just can't change it.
- The hologram singer is real-time three.js: `src/concert/Hologram3D.tsx` (rigged body parts as surface-sampled point clouds + custom shader, projector beam, rings, dust). Lazy-loaded on the landing stage and in `/concert`. The Lottie singer is still used on posters.

### Landing parallax

- `src/landing/Parallax.tsx` (Motion `useScroll`/`useTransform`) wraps features, the vote card, ticket tiles, and the QR; the hero text/stage/lights use page-scroll transforms in `Landing.tsx`. All disabled for reduced motion.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config` file; styles start from `@import "tailwindcss"` in `src/index.css`)
- Deployed on Vercel: every push to `main` auto-deploys to production through the GitHub integration (no GitHub Actions)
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

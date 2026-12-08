<div align="center">

# HOLOSTAGE

**Live holographic concerts you can scan into.**

A DJ creates a concert and puts its QR on the big screen. Everyone who scans in appears as a hologram fan<br/>
in a shared virtual venue, in front of a real-time 3D hologram singer, hearing exactly what the DJ plays.

[**Live site →**](https://figma-vibecode-hackathon.vercel.app) &nbsp;·&nbsp; [Host a concert](https://figma-vibecode-hackathon.vercel.app/dj) &nbsp;·&nbsp; [Join with a code](https://figma-vibecode-hackathon.vercel.app/concert)

Built in a 45-minute vibe-coding hackathon · Theme: *Holographic Concert*

</div>

---

## ✨ Features

| | |
|---|---|
| 🎧 **DJ accounts + concerts** | A DJ signs up (email + password) and creates concerts. Each gets a unique 6-character code and QR. |
| 📡 **Live now** | The landing page lists every concert whose DJ is live (title, now playing, fan count), updated in real time. |
| 📱 **Scan-in rooms** | Every phone that scans a concert's QR appears as a glowing fan in that room's crowd. Rooms are fully separate. |
| 🎛️ **DJ booth** | Paste a **YouTube** (video or playlist), **SoundCloud**, **Spotify** or direct audio-file link, then play it now or add it to the queue. Every device's player follows, and tracks auto-advance. Keyboard controls: `← →` prev/next, `1–9` jump, `S` shuffle, `B` booth, `Q` QR, `M` player, `?` help. Only the concert's creator gets the booth: the server verifies their Supabase token. |
| 📣 **DJ promos** | Spotlight a promo (headline, details, link, image) on every screen for 15s, or run promos as a ticker. |
| 🧑‍🎤 **3D hologram singer** | A real-time three.js performer: ~15k surface-sampled particles with a custom shader, projector beam, floor rings and dust. |
| 🔥 **Live reactions** | Fans tap emojis that float above their character on every screen. |
| 🌊 **Liquid UI** | Thermal-gradient "liquid" visuals, film grain, heavy italic type, scroll parallax, all animated with Motion and reduced-motion aware. |

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing /] -- lobby --> WS
    C[Room /c/:code] -- fan / DJ token --> WS
    D[DJ /dj] --> SB
    C -. iFrame API .-> SP[(Spotify embed)]
  end
  WS[API Gateway WebSocket] --> LMB[Lambda<br/>holostage-concert-ws]
  LMB --> DDB[(DynamoDB<br/>connections + room state)]
  LMB -- verify DJ + concert --> SB[(Supabase<br/>auth + concerts)]
  V[Vercel] -. hosts .-> Browser
```

- **Frontend:** Vite + React 19 + TypeScript, Tailwind CSS v4, Motion, three.js, deployed on **Vercel** (every push to `main` auto-deploys).
- **Live room:** **AWS API Gateway WebSocket → Lambda → DynamoDB** (`infra/concert-ws/`). Each room's roster, reactions, playlist, current track and promos are broadcast to that room only.
- **Accounts + concerts:** **Supabase** Auth (email/password) and a `concerts` table with RLS: anyone can read, only the owner can create/rename/delete (`supabase/migrations/`).

### WebSocket protocol

| Client sends | Server |
|---|---|
| connect `?room&name&seed&device[&token]` | 404 for unknown rooms; `host` role only if the token's user owns the concert |
| `{type:'hello'}` | room gets `{type:'roster', roster, you, isHost, state}` |
| `{type:'react', emoji}` | room gets `{type:'react', from, emoji}` |
| `{type:'playlist', url, mode}` *(DJ only)* | loads a YouTube / SoundCloud / Spotify / audio link (`mode: 'append'` queues it); room gets `{type:'state', state}` |
| `{type:'song', index}` *(DJ only)* | room gets `{type:'state', state}` |
| `{type:'ad', action, …}` *(DJ only)* | add / remove / show / ticker; room gets `{type:'state', state}` |
| `{type:'lobby'}` | sender gets `{type:'lobby', rooms}`; landing connections get pushes on every change |

Non-DJ attempts at DJ messages get `{type:'denied'}`.

## 🗺️ Routes

| Path | What it is |
|---|---|
| `/` | Landing page: live concerts, 3D stage, how it works |
| `/dj` | DJ sign-up / sign-in, create and manage concerts |
| `/c/:code` | A concert's live room (the creator gets the DJ booth) |
| `/concert` | Join a concert by typing its code |
| `/lab` | Hidden UI-style lab: one login screen in 16 styles |

## 🚀 Getting started

```bash
npm install
cp .env.example .env.local   # add your Supabase URL + anon key (optional)
npm run dev                  # http://localhost:5173
```

| Command | Does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check + production build (run before pushing) |
| `npm run preview` | Serve the production build |
| `npm run lint` | Oxlint |

**Env vars** (`.env.local` and Vercel project settings): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Only the public anon key belongs in the frontend. Local-only: `VITE_CONCERT_WS_URL` (point at a dev backend, `STAGE=dev infra/concert-ws/deploy.sh`) and `VITE_PUBLIC_ORIGIN` (e.g. your LAN IP so phone QRs reach your dev server).


## 🔁 CI/CD

Every push to `main` ships everything; nothing is deployed by hand.

```mermaid
flowchart LR
  P[git push main] --> V[Vercel<br/>build + deploy frontend]
  P --> GA[GitHub Actions: CI]
  GA --> B[Build job<br/>npm ci · type-check + build · Lambda syntax check]
  B --> D[Deploy backend job<br/>OIDC → AWS · infra/concert-ws/deploy.sh]
```

| Trigger | What runs |
|---|---|
| Pull request | Build job only (catches type errors before merge) |
| Push to `main` | Build, then backend deploy to AWS. Vercel deploys the frontend in parallel |
| Manual (`Run workflow`) | Same as a push to `main` |

- Workflow: `.github/workflows/ci.yml`. The backend job runs only after the build passes.
- **No AWS keys in GitHub.** Actions signs in with OIDC as the `holostage-github-deploy` role, which only main-branch runs of this repo can assume and which can only touch `holostage-concert*` resources.
- One-time setup (already done): `infra/concert-ws/github-oidc.sh` creates the OIDC provider and role, and sets the repo variables `AWS_ROLE_ARN`, `AWS_REGION`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (public values).
- Keep backend changes backward-compatible: Vercel and the backend deploy at the same time, so for about a minute the new frontend may talk to the old backend.

## ☁️ Backend (AWS)

The concert room runs on a personal AWS account via the `personal` CLI profile, in `us-west-2`.

```bash
infra/concert-ws/deploy.sh                       # create/update API, Lambda, table, role (idempotent)
infra/concert-ws/budget.sh you@example.com       # $3/month budget with email alerts
AWS_PROFILE=personal infra/concert-ws/teardown.sh  # delete everything
```

**Cost guards:** API throttling (25 msg/s, burst 50), on-demand DynamoDB with a 6h TTL on connections, 3-day log retention, and a $3/month budget alert. A hackathon-sized crowd stays inside the AWS free tier.

## 📁 Project structure

```
src/
  landing/     Landing page (live concerts, stage, parallax)
  dj/          DJ account + concert dashboard
  concert/     Room page, join-by-code, three.js hologram, Spotify sync
  lib/         Supabase client, auth, concerts, palettes, URLs
  ui/          Shared brand bits (logo, arrow, liquid field)
  lab/         Hidden style lab
infra/concert-ws/  Lambda source + deploy / budget / teardown scripts
supabase/migrations/  Database schema + RLS
```

## 🎤 Demo in 60 seconds

1. On the laptop, sign in at **`/dj`**, create a concert and click the QR card for the full-screen code.
2. Everyone scans: they appear in the crowd, and the concert shows up under **Live now** on the landing page.
3. Open the 🎧 DJ booth, paste a YouTube playlist link (full songs), tap a track or press `→`: every phone follows.
4. Push a promo with **Spotlight**, and ask for reactions.

---

<div align="center">
<sub>All performers are holograms. The goosebumps are real.</sub>
</div>

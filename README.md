<div align="center">

# HOLOSTAGE

**Live holographic concerts you can scan into.**

Point your phone at a QR code and you appear as a hologram fan in a shared virtual venue,<br/>
dancing in front of a real-time 3D hologram singer, with the music synced to every device.

[**Live site →**](https://figma-vibecode-hackathon.vercel.app) &nbsp;·&nbsp; [Concert room](https://figma-vibecode-hackathon.vercel.app/concert) &nbsp;·&nbsp; [Holo-pass](https://figma-vibecode-hackathon.vercel.app/pass)

Built in a 45-minute vibe-coding hackathon · Theme: *Holographic Concert*

</div>

---

## ✨ Features

| | |
|---|---|
| 📱 **Scan-in concert room** | The landing page's hero is a live QR. Every device that scans it joins `/concert` as a glowing fan in the crowd; the room count updates in real time. |
| 🧑‍🎤 **3D hologram singer** | A real-time three.js performer: a rigged body sampled into ~15k particles with a custom shader (scanlines, scan sweep, beat pulse, glitch tears), a projector beam, floor rings and rising dust. |
| 🎛️ **Host-controlled music** | The desktop "venue screen" picks the song; every phone's Spotify player follows it. Phones can't change the song: the server rejects it. |
| 🔥 **Live reactions** | Fans tap emojis that float above their character on every screen. |
| 🎟️ **Holo-pass posters** | Claim a pass and get a shareable poster with a one-of-a-kind procedural hologram and "your song", exportable as PNG. |
| 🌊 **Liquid UI** | Thermal-gradient "liquid" visuals, film grain, heavy italic type, scroll parallax, all animated with Motion and reduced-motion aware. |

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Browser
    L[Landing /] -- spectator --> WS
    C[Concert room /concert] -- fan / host --> WS
    P[Holo-pass /pass, /p/:id] --> SB
    C -. iFrame API .-> SP[(Spotify embed)]
  end
  WS[API Gateway WebSocket] --> LMB[Lambda<br/>holostage-concert-ws]
  LMB --> DDB[(DynamoDB<br/>connections + song state)]
  SB[(Supabase<br/>posters + realtime)]
  V[Vercel] -. hosts .-> Browser
```

- **Frontend:** Vite + React 19 + TypeScript, Tailwind CSS v4, Motion, three.js, deployed on **Vercel** (every push to `main` auto-deploys).
- **Live room:** **AWS API Gateway WebSocket → Lambda → DynamoDB** (`infra/concert-ws/`). Rosters, reactions and the current song are broadcast to every connection.
- **Holo-passes:** **Supabase** Postgres table `posters` with RLS and realtime (`supabase/migrations/`). Falls back to `localStorage` if no backend is configured.

### WebSocket protocol

| Client sends | Server broadcasts |
|---|---|
| connect `?name&seed&device` | — |
| `{type:'hello'}` | `{type:'roster', roster, you, song}` |
| `{type:'react', emoji}` | `{type:'react', from, emoji}` |
| `{type:'song', index}` *(desktop host only)* | `{type:'song', index}` or `{type:'denied'}` to the sender |

`device=spectator` connections (the landing page counter) receive updates but never appear in the crowd.

## 🗺️ Routes

| Path | What it is |
|---|---|
| `/` | Landing page: live room QR, 3D stage, encore vote, tickets |
| `/concert` | Live virtual venue (join with a name; the desktop screen is the host) |
| `/pass` → `/p/:id` | Claim a holo-pass → your shareable poster |
| `/holograms` | Hidden gallery of procedural holograms (shuffle) |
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

**Env vars** (`.env.local` and Vercel project settings): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Only the public anon key belongs in the frontend.

> QR codes always point at the live URL (`src/lib/urls.ts`), so phones can scan them even while you demo on localhost.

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
  landing/     Landing page sections (hero QR, stage, vote, tickets, parallax)
  concert/     Live room, three.js hologram, Spotify sync
  pass/        Holo-pass form, poster, poster page, hologram gallery
  lib/         Supabase client, posters data, procedural hologram, URLs
  ui/          Shared brand bits (logo, arrow, liquid field)
  lab/         Hidden style lab
infra/concert-ws/  Lambda source + deploy / budget / teardown scripts
supabase/migrations/  Database schema + RLS
```

## 🎤 Demo in 60 seconds

1. Put the landing page on the projector. Ask everyone to **scan the QR**: watch the live count climb.
2. Scroll to show the parallax and the **3D hologram**.
3. Open **`/concert`** on the projector: every phone is now a fan in the crowd. Ask for reactions.
4. Hit **♫**, then use **← →**: every phone's music switches; phones can't override it.

---

<div align="center">
<sub>All performers are holograms. The goosebumps are real.</sub>
</div>

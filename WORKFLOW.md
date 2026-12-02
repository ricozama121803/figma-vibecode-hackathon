# Tonight's Workflow (Vibe-Codeathon, Wed Dec 2)

Build window: **5:25–6:10 (~45 min)**. Demos 6:10–6:30.
Judged on: **Best UI/UX** · **Most Technical** · **Closest to Theme**.
Team: **2 people** (me + 1 partner, assigned at the event). One designs, one builds.

## Before 5:25

- [ ] **Pick your UI style now.** Use the hidden Style Lab: https://figma-vibecode-hackathon.vercel.app/lab (or `/lab` on localhost; bottom bar, ← →): 15 styles from the UI/UX Playbook.
- [ ] Hit **Copy prompt** on your chosen style and save it somewhere (notes app). That's your Figma Make / Claude style prompt tonight.
- [ ] Get your partner's GitHub username, add them to the repo (see `TODO.md`), send them `.env.local` privately.
- [ ] Decide roles:
  - **Designer:** prompts Figma Make
  - **Builder:** works with Claude on logic, data, and wiring
- [ ] Start Claude in the repo: `cd ~/projects/figma-vibecode/figma-vibecode-hackathon && claude`
- [ ] Send your partner the `/lab` link so you can pick a style together.

## The 45 minutes

| Time | Designer (Figma Make) | Builder (Claude) |
|---|---|---|
| **0–3 min** | Agree on **one core flow** that shows the theme in 5 seconds, plus **one "technical" touch** | Same |
| **3–12 min** | Prompt Figma Make: theme + style + the main screen | Tell Claude the idea; have it stub the screens, mock data (`src/data/*.ts`), and state |
| **12–15 min** | Paste the Make link to Claude | Claude ports the design onto the stubbed logic. **Build, commit, push.** The live URL now works. |
| **15–35 min** | Polish in Make if needed, or test the live URL on a phone | Build the core flow end to end with Claude. Commit and push after each working piece. |
| **35–42 min** | Write the 30-second demo pitch | Polish: animations (Motion), empty states, mobile at 375px |
| **42–45 min** | Final check on phone | Remove leftover starter text, final `npm run build` + push |

## Prompt templates

**Figma Make (designer):**
> A [screen, e.g. "home screen"] for an app about **[theme]**. Style: **[clay / frosted glass / neo-brutalist / editorial]**. Mobile-first. Include [key elements]. Make it interactive.

**Claude, first prompt (builder):**
> Theme is **[theme]**. Idea: [one sentence]. Core flow: [screen A → action → screen B]. Stub the screens with mock data now; we'll paste a Figma Make link for the look in ~10 min.

**Claude, after the design is ready:**
> Here's the Figma Make link: [link]. Port it onto our existing screens and logic. Keep Motion animations subtle. Build, commit, push.

## Rules of thumb

- **Figma Make is for the big look; Claude is for everything else.** Small tweaks ("bigger button", "add a results screen") go straight to Claude; a round trip through Make costs too much time.
- **Push early, push often.** Every push redeploys https://figma-vibecode-hackathon.vercel.app. A broken `main` breaks the demo.
- **One flow, polished** beats three half-working features.
- **Theme in 5 seconds:** the headline/hero should say it outright.
- **"Most Technical" ideas** (pick ONE, only if time allows):
  - Supabase realtime (shared live data across phones in the room)
  - A slick Motion interaction (drag, shared-element/layout transitions, scroll effects)
  - `localStorage` persistence + a smooth multi-step flow
- **Two people on `main`:** always `git pull --rebase` before `git push`.
- **No backend unless the idea needs it.** Mock data is fine and never breaks.

## Demo (6:10)

1. Open the live URL on a phone or laptop.
2. Say the theme + idea in one sentence.
3. Run the core flow once, slowly.
4. Point out the technical touch.
5. Done in under 60 seconds.

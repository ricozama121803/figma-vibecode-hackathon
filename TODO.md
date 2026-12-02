# TODO: Vibe-Codeathon (Wed Dec 2, 5:00–6:45 PM, E-SW011)

Build window is only **~45 min (5:25–6:10)**. Demos 6:10–6:30.
Prizes: Best UI/UX · Most Technical · Closest to Theme.

## Already set up ✅

- Repo: https://github.com/ricozama121803/figma-vibecode-hackathon (public, `main`)
- Live: https://figma-vibecode-hackathon.vercel.app (auto-deploys on every push to `main`)
- Stack: Vite + React + TS + Tailwind v4 (see `CLAUDE.md`)
- Supabase connected (optional backend): `src/lib/supabase.ts`, keys in `.env.local` + Vercel
- Claude Code plugins: Figma (logged in, CSUF EDU account) and frontend-design
- Supabase MCP config in `.mcp.json`

## Before the event

- [x] Start a new Claude session here: `cd ~/projects/figma-vibecode/figma-vibecode-hackathon && claude`
- [x] Approve the `supabase` MCP, then `/mcp` → supabase → log in
- [x] Test it: ask Claude "list my Supabase tables" (empty is fine)
- [x] Save the Supabase DB password somewhere besides `.env.local` (`~/projects/figma-vibecode/supabase-db-pass.bak`)
- [ ] Practice run **in this repo** (mock theme "Small acts of kindness")
  - Make a Figma Make file in **Enrico Team**, paste the link to Claude, have it build the UI in React + Tailwind
  - Run `npm run dev` here to preview at http://localhost:5173
  - **Don't push practice work** (every push to `main` redeploys the live site)
  - When done, reset to the pre-practice commit: `git reset --hard <commit>` + `git clean -fd` (ask Claude for the hash)
- [ ] Bring laptop and charger

## Once you know your partner (assigned at the event)

- [ ] Add them to GitHub, then they accept the invite:
  ```bash
  gh api -X PUT repos/ricozama121803/figma-vibecode-hackathon/collaborators/PARTNER_USERNAME -f permission=push
  ```
- [ ] They run: `git clone https://github.com/ricozama121803/figma-vibecode-hackathon && cd figma-vibecode-hackathon && npm install`
- [ ] They need `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (share privately, not in git)
- [ ] If they'll use the Supabase MCP, invite them in the Supabase dashboard (Organization → Team)
- [ ] Optionally invite them to the Figma Make file

## Animation tooling (set up)

- [x] `motion` installed; `/motion` skill + `motion` MCP (free) in this repo
- [x] `figma-implement-motion` skill (ships with the Figma plugin)
- [x] LottieFiles MCP added (user scope)
- [ ] Restart Claude Code, then `/mcp` → approve `motion`; `/mcp` → `lottiefiles` → sign in

## First 10 minutes after the theme reveal

1. **0–3 min:** Pick one core flow that makes the theme obvious in 5 seconds, plus one visible "technical" touch.
2. **3–7 min:** One person prompts Figma Make for the main screen; the other has Claude stub the screen and mock data.
3. **7–10 min:** Pull the Figma design in (paste the link to Claude), get v1 running, commit and push so the live URL is demoable.

## Before demos (6:05)

- [ ] Delete the starter's "Supabase connected" badge
- [ ] Last push, confirm the live URL works on your phone

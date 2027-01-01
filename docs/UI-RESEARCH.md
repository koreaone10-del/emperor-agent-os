# UI research — advanced open-source agent interfaces (2027-01-01)

Goal: an interface worthy of an agent. Luxury, one screen, almost no text.
We studied the patterns of the leading open-source chat/agent UIs and built an
original design inspired by those patterns. **No code, assets or branding were
copied from any of them.**

## References studied

| Project | What it is | License | Patterns worth learning from |
|---|---|---|---|
| Open WebUI | Full self-hosted chat app (Svelte) | Open WebUI License (BSD-3 + branding clause; branding removal restricted above 50 users) | Calm centered empty state, floating rounded composer, quiet message column, suggestion prompts |
| LibreChat | Full self-hosted chat app (React) | MIT | ChatGPT-class thread rhythm, artifacts, agent/tool activity shown inline instead of paragraphs of status text |
| LobeChat / LobeHub | Full self-hosted agent workspace (Next.js) | LobeHub Community License (Apache-2.0 based; distributing derivatives needs a commercial license) | The most polished visual layer of the three: glass surfaces, soft glows, agent avatars, fluid motion — proof that polish is a feature |
| assistant-ui | Composable React chat primitives | MIT | Thread / Composer / Message as primitives; streaming with auto-scroll physics, retries, tool-call UI as small inline components |
| CopilotKit | Agentic UI SDK (AG-UI protocol) | MIT | Agent activity as live shared state in the UI; human-in-the-loop as small inline cards, not dashboards |
| Vercel AI Chatbot | Next.js reference template | Apache-2.0 | Minimal centered column, suggestion chips, resumable streaming, artifact panel pattern |
| Jan | Offline desktop assistant | Apache-2.0 (attribution requested) | Native-feeling restraint: one thread, one composer, settings tucked away |
| AnythingLLM | Desktop/Docker RAG + agent app | MIT | Workspace simplicity for non-technical users; complexity hidden behind one entry point |

Sources: project repositories and license files, cross-checked against
independent comparisons (Dec 2026 – Jan 2027). Licenses above are why we did
**not** fork any of them: Open WebUI and LobeChat restrict rebranding /
derivative distribution, and the MIT/Apache ones are frameworks whose weight
(React/Next/Docker stacks) would bury a one-screen free agent.

## What makes them feel premium (and what we took)

1. **One column, centered, generous whitespace.** Nothing competes with the task.
2. **A floating glass composer** — large radius, soft shadow, focus glow — is
   the single call to action. Everything else is quiet.
3. **An empty state with presence**, not instructions: a mark, a short line,
   then silence.
4. **Agent activity as light, not text**: pulsing nodes / shimmer / streaming
   reveal instead of status paragraphs.
5. **Assistant answers without heavy bubbles** (plain text column, hairline
   accent); user messages as small tinted pills.
6. **Settings behind one discreet control**; no selectors, panels or footers
   on the main surface.
7. **Typography and motion carry the luxury**: premium Arabic type
   (IBM Plex Sans Arabic with system fallback), slow breathing glow,
   fade/slide/blur message entry, reduced-motion respected.

## Emperor's original art direction

Obsidian black, champagne gold, 1px gold hairlines, glassmorphism, a luminous
orbital crown orb that reacts to state (idle / thinking / done), three swarm
nodes, one discreet strength ring fed by real counters, swarm/fast as a
minimal segmented toggle inside the composer, device contribution and language
inside a single dot-menu. Arabic-first RTL with auto-detection. No emojis as
icons — inline SVG only. Dark luxury only, mobile-first, no horizontal overflow.

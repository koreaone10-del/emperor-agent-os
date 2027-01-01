# Architecture — V4 luxury swarm

```text
Browser / PWA (Arabic-first RTL, auto language, ONE composer)
  ├─ Orbital crown orb (idle / thinking / done) + 3 swarm nodes
  ├─ Strength ring: one number, real counters from /api/swarm-stats
  ├─ Dot-menu only: device-contribution switch + language
  └─ Thumb ratings on answers; cached answers show a tiny time pill
        │  heartbeat (anonymous session) · agent · rate · stats
Cloudflare Worker (free tier)
  ├─ Shared answer cache: Cache API (edge) + D1 answers (global)
  │    generic tasks only; personal/account/contextual never cached
  ├─ Request coalescing: identical in-flight tasks share one computation
  ├─ Parallel swarm: Analyst + Planner + Builder (free Workers AI models)
  │    → Leader synthesis; fast mode = one light model
  ├─ Adaptive routing: D1 model_stats orders the free-model fallback chain
  ├─ Collective patterns: D1 patterns (category+keywords, no personal data)
  ├─ Presence + counters: D1 presence/stats → /api/swarm-stats
  └─ Fairness: per-session/IP limits, auto-fast trivial tasks, backoff
        │
Workers AI free quota (shared) · D1 free tier — nothing else.
No external model providers. No credentials anywhere.
```

## Why more users = stronger/faster/smarter (honestly)
- Faster: cache-hit rate and coalescing grow with repeated/similar tasks.
- Smarter: pattern library + ratings + routing stats improve with volume.
- Stronger: presence/contributors visible in one ring; quota spent only on
  genuinely new work.
- Limits: shared free quota is finite; this is cache+patterns+routing+voting,
  not model retraining and not unlimited compute.

## UI research
See `docs/UI-RESEARCH.md`: Open WebUI, LibreChat, LobeChat, assistant-ui,
CopilotKit, Vercel AI Chatbot, Jan, AnythingLLM — licenses and the premium
patterns adopted into an original obsidian-and-gold design.

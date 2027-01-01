# الإمبراطور — Emperor Agent OS

A free swarm AI agent in an obsidian-and-gold luxury interface.
One screen, one composer, almost no text. **Everything free, no credentials,
no sign-up.** Live: https://emperor-agent-os.koreaone10.workers.dev

## Core goal (Nom)
> The agent must run free, with a swarm system: the more users, the stronger,
> faster and smarter the agent becomes. Luxury interface, no extra fields,
> no annoying text, no credential-based models — everything free.

## Interface (V4)
Original design after researching advanced open-source agent interfaces
(see `docs/UI-RESEARCH.md` — patterns only, no copied code/assets/branding):
luminous orbital crown orb reacting to state, three swarm nodes, one floating
glass composer with a minimal swarm/fast toggle, one discreet strength ring
(real counters), device contribution + language inside a single dot-menu.
Arabic-first RTL, auto-detected language, IBM Plex Sans Arabic, inline SVG
icons, mobile-first.

Removed in V4: platforms panel and its backend, suggestion chips, subtitle and
footer text, stats strip, language selector, mic/share buttons — and every
external credential-based model provider, in code, config and docs.

## How it scales with users (real mechanisms)
1. **Shared answer cache** — identical/near-identical generic tasks (Arabic
   normalization included) answered instantly from Cloudflare Cache API + a
   global D1 free-tier table, at zero model quota. Personal/account tasks and
   context-dependent chats are never cached.
2. **Request coalescing** — simultaneous identical tasks share one computation.
3. **Parallel swarm** — Analyst, Planner and Builder sub-agents run in
   parallel on different free Cloudflare Workers AI models; a Leader
   synthesizes. Fast mode = one light model; trivial tasks auto-route to it.
4. **Adaptive routing** — per-model success/latency/rating stats (D1) order
   the fallback chain among the free Workers AI models only.
5. **Collective learning** — anonymized task patterns (category + keywords,
   never personal data) reuse proven answer structures; thumb ratings feed
   pattern/model quality, and down-voted cached answers are evicted.
6. **Swarm presence & strength** — anonymous heartbeat sessions and real
   counters behind `GET /api/swarm-stats`; the ring shows the score only.
7. **Opt-in device contribution** — off by default, one switch in the
   dot-menu; the browser classifies tasks locally and caches repeated answers
   on-device. No background mining, no heavy downloads.
8. **Fairness** — per-session/IP rate limits, cache-first, small models
   first, a short Arabic backoff message when the shared free quota is busy.

### Honest limits
The shared free quota (Workers AI daily allowance + D1 free tier) is finite.
More users make the agent faster/smarter through cache, patterns, routing and
voting — not model retraining, not unlimited compute. There is no paid or
credential-based fallback by design.

## API
- `GET /api/health` · `GET /api/swarm-stats`
- `POST /api/agent` `{message, mode: swarm|fast, lang, history, sessionId, signals?}`
- `POST /api/heartbeat` `{sessionId, contribute}` · `POST /api/rate`
  `{cacheKey, patternKey, model, rating}`

## Run / test / deploy
```bash
npm test            # swarm logic + UI declutter/no-credential guards
npm run check
npm run bundle      # single-file bundle for the connected Cloudflare deploy
python3 scripts/deploy-api.py   # free deploy via connected Cloudflare account
```

## Security & privacy
No passwords, no credentials, no sign-up. Shared memory stores only generic
answers, anonymized patterns and aggregate counters. Presence is an anonymous
random session id. Device contribution is opt-in and local.

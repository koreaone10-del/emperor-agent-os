# Emperor Agent OS — Project Handoff

Live: https://emperor-agent-os.koreaone10.workers.dev
Health: https://emperor-agent-os.koreaone10.workers.dev/api/health
Swarm stats: https://emperor-agent-os.koreaone10.workers.dev/api/swarm-stats

## Product rules
- Free agent for thousands of users, swarm system: more users = stronger, faster, smarter.
- No model API keys anywhere; everything free (Cloudflare Workers AI + D1 + Cache).
- Luxury minimal interface: obsidian black + champagne gold, one task composer, almost no text, no extra fields.
- Arabic-first RTL, multilingual.

## Stack
- Cloudflare Worker (src/worker.js, src/swarm-core.js), static UI in public/.
- Workers AI binding: AI. D1 database: emperor-agent-os (binding DB). Cache API for swarm memory.
- Tests: tests/swarm.test.mjs, tests/ui.test.mjs (11/11 passing at export).
- Build bundle: node scripts/build-cloudflare-bundle.mjs -> dist/worker.bundle.js
- Config: wrangler.jsonc. Docs: README.md, docs/ARCHITECTURE.md, docs/DEPLOY.md, docs/RESEARCH.md, docs/UI-RESEARCH.md.

## Swarm brain
- Parallel analyst/planner/executor sub-agents on free Workers AI models, leader synthesis.
- Shared swarm memory for repeated general tasks (personal tasks never cached), concurrent identical-task coalescing.
- Adaptive model routing from success/latency/rating stats in D1, anonymized pattern library, thumbs ratings evict bad cached answers.
- Fair per-session/IP limits, fast mode for trivial tasks, real swarm-strength counter.
- Honest limit: shared free quota is finite; intelligence gain = memory + patterns + routing + voting, not retraining.

## Export
Exported 2027-01-01 as a complete copy for continued work elsewhere. No secrets included.

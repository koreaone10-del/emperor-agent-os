# Emperor Agent OS — Research notes

## Honest conclusion
There is no unlimited free frontier-model cloud. The winning free stack for
this product is **Cloudflare Workers AI (free quota) + shared swarm memory**:
cache, coalescing, patterns, ratings and adaptive routing make every new user
add speed and quality for everyone, with zero credentials anywhere.

- Workers AI free allowance is shared across all users, so the design spends
  it only on genuinely new work: cache-first, small models first, fast mode
  for trivial tasks, fair per-session/IP limits, short backoff when busy.
- D1 free tier holds the global answer cache, anonymized patterns, model
  stats, presence and counters. Cache API serves hot answers at the edge.
- Credential-based external model providers were removed entirely (Nom,
  2027-01-01): everything free, nothing to configure, nothing to leak.
- Interface research lives in `docs/UI-RESEARCH.md`.

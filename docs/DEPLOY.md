# Deploy — free, connected Cloudflare account

```bash
npm test
npm run check
npm run bundle                 # dist/worker.bundle.js (API + embedded UI)
python3 scripts/deploy-api.py  # PUT via the connected Cloudflare account
```

Bindings (free tier): Workers AI (`AI`) + D1 database `emperor-agent-os`
(`DB`). No credentials are stored in this project, and none are needed by
users or owner to run the agent. Live:
https://emperor-agent-os.koreaone10.workers.dev

GitHub upload remains pending the owner creating the empty private
`emperor-agent-os` repository and granting access; deployment does not
depend on it.

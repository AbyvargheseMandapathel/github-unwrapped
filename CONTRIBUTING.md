# Contributing

Thanks for helping make Git Wrapped better.

## Run it locally

```bash
npm install
cp .env.example .env.local   # set GITHUB_TOKEN
npm run dev
```

Only `GITHUB_TOKEN` is needed. Without `DATABASE_URL` and `REDIS_URL`, everything runs in memory.

## Pull requests

- Open an issue first for bigger changes, so we can agree on the approach.
- Keep each PR to one change. Make sure `npm run build` passes.
- For UI changes, check light and dark themes and a phone-sized screen, and add a screenshot.
- Never commit secrets or `.env` files.

## Good first ideas

- New stats or story slides (`lib/stats.js`, `components/Story.jsx`)
- New developer archetypes (`archetype()` in `lib/stats.js`)
- Accessibility and performance fixes

Security problems go through [SECURITY.md](SECURITY.md), not public issues.

# Green Mohawk Labs

Serious engineering. Unreasonable curiosity.

An EmDash `1.7.1` / Astro project targeting Cloudflare Workers with D1 and R2. The native admin handles editorial work; the public frontend is not built yet.

## Project documentation

All project documentation lives in `docs/`. Start with:

- `docs/PROGRESS.md` — current state, outstanding risks and next action
- `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`
- `docs/IMPLEMENTATION_PLAN.md` — milestone scope
- `docs/decisions/PHASE_1_DECISIONS.md` — approved decisions
- `docs/reports/PHASE_1_REPORT.md` — implementation and verification evidence
- `docs/MEDIA_POLICY.md` — public-safe-only upload rule
- `AGENTS.md` — rules for coding agents

Historical Phase 0/1 material is preserved under `docs/history/`, `docs/reports/` and `docs/agents/`.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:4321/_emdash/admin` for the CMS and `http://localhost:4321` for the site. The local D1 database and R2 bucket are defined in `wrangler.jsonc`.

Schema is version-controlled in `seed/seed.json`. Regenerate types with `node scripts/generate-types.mjs`; regression tests are in `tests/`.

## Checks

```bash
node --test tests/access.test.mjs
node tests/privacy-fixtures.mjs
npm run typecheck
npm run build
```

## Deployment

`npm run deploy` runs `astro build && wrangler deploy`. Do not deploy, change DNS or provision paid resources without operator approval.

## License

See `LICENSE`.

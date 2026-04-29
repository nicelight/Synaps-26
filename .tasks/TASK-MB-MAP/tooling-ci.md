---
description: Zonal report for tooling and CI during /map-codebase.
status: active
---
# Tooling / CI Report

## Evidence
- `package.json` defines a private ESM Node package `synaps-mvp` with Node `>=20.0.0`.
- Scripts: `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run db:verify`.
- `tsconfig.json` compiles `backend/src/**/*.ts`, `frontend/src/**/*.ts` and `frontend-admin/src/**/*.ts` into `dist/` with `strict: true`, declarations and sourcemaps.
- `node_modules/` and generated `dist/` are present in the workspace and are implementation/generated artifacts, not Memory Bank sources.

## Facts
- The repository is already a TypeScript implementation workspace, not a docs-only PRD repository.
- There is no git repository metadata in the current workspace root according to environment context.
- No external CI config was detected in the sampled root entries.

## Needs Verification
- Whether `dist/` is intentionally committed or only local build output requires git/index visibility that is unavailable in this workspace.

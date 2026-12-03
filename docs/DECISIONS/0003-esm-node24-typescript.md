# 0003 – ESM, Node 24 LTS and strict TypeScript

- Status: Accepted
- Date: 2026-12-03

## Context

The brief asked for Node 22 or a currently supported compatible LTS. At setup (Dec 2026), Node 24 is the
Active LTS line and was installed locally (v24.22.3); Node 22 is in maintenance.

## Decision

- Target **Node 24 LTS** in Docker (`node:24-slim`), CI and `.nvmrc`; `engines.node: ">=22.12"` keeps Node 22 workable.
- Native ESM (`"type": "module"`, `module`/`moduleResolution: NodeNext`, `.js` suffixes in relative imports).
- TypeScript 6 strict + `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`.
- `tsx` for dev/watch and the seed script; `tsc` builds `dist/` from `tsconfig.build.json`.
- ESLint 10 flat config with `typescript-eslint` **strictTypeChecked** and Prettier.

## Consequences

- Fewer runtime surprises; type errors fail CI.
- ESM requires explicit `.js` import paths, which is easy to forget, but `tsc` catches it.
- Strict lint rules occasionally need a justified, commented disable.

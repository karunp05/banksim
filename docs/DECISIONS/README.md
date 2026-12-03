# Architecture Decision Records

Short records of significant decisions: context, decision, consequences. Add a new numbered file for each
decision; supersede rather than rewrite old ones.

| #                                       | Decision                                             | Status   |
| --------------------------------------- | ---------------------------------------------------- | -------- |
| [0001](0001-modular-monolith.md)        | Modular monolith with feature modules                | Accepted |
| [0002](0002-sqlite-prisma.md)           | SQLite + Prisma 7 with better-sqlite3 adapter        | Accepted |
| [0003](0003-esm-node24-typescript.md)   | ESM, Node 24 LTS, strict TypeScript                  | Accepted |
| [0004](0004-postman-v3-yaml.md)         | Postman v3 YAML collection as source of truth        | Accepted |
| [0005](0005-error-envelope-trace-id.md) | Standard error envelope and X-Request-Id correlation | Accepted |

Template:

```markdown
# NNNN – Title

- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

## Decision

## Consequences
```

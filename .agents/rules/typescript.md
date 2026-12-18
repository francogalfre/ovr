---
description: TypeScript rules for every app and package
paths:
  - "**/*.ts"
  - "**/*.tsx"
---

# TypeScript

Full rules: `documentation/code.md`. The ones broken most often:

- No comments in code, except a short header comment at the top of a file when the file cannot be understood without it. Never `oxlint-disable`, `@ts-ignore` or `@ts-expect-error`.
- No `any`, no type assertions (`as`, `!`), only `as const`.
- Top-level functions use `function`. Named exports only, default exports only where a tool demands one.
- Imports through the package name or `@/`, never `./` or `../`. `import type` for types.
- Parameters typed by a named type, never an inline object literal.
- One lowercase word per file and folder. Split by folder, not by file name. Under 300 lines.
- Types and Zod schemas in the feature's `schema.ts`, behavior in its own module.
- Parse anything external with Zod at the boundary.
- A blank line between each logical step of a function.
- Tests in `tests/` mirror `src/`. No module mocking: pass a fake through the real interface.

---
description: Writing rules for documentation and markdown
paths:
  - "**/*.md"
---

# Documentation

- `documentation/` is the single source of truth. Update it in the same branch as the change it describes.
- English, short direct sentences, no filler, no emojis.
- Never use the em dash character. Use a comma, a colon or two sentences.
- New locked decisions go in `documentation/engineering.md` with the date. Old ones are never edited, a new line replaces them.
- Facts the next agent needs that are not rules yet go in `.agents/MEMORY.md`, dated.
- Never run a formatter over `documentation/`, `.agents/` or `tools/`.

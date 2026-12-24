# @ovr/observability

Structured logs and spans, with secrets and media removed before anything is kept.

## Folders

- `src`: logger, buffer, console sink, redaction and export

## Read first

- `src/logger.ts`
- `src/redact.ts`: what is never logged.
- Logging is off unless the app turns it on.

## May import

nothing from the workspace.

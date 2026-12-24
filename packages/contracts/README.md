# @ovr/contracts

Types and Zod schemas shared by the other packages. Everything from outside is parsed with these.

## Folders

- `src/live`: the live session contract and a fake session for tests
- `src/overlay, diagram, hands, object, room`: what each drawing tool accepts
- `src/guide, memory, key, find`: tasks, memory, keys and search
- `src/point, sketch, answer, provider`: model requests and answers

## Read first

- `src/live/contract.ts`: what a live session is.
- `src/overlay/schema.ts`: what a mark is.

## May import

`@ovr/observability` and Zod.

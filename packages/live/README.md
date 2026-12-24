# @ovr/live

The same calls for any provider. It picks Gemini or OpenAI from the user's choice.

## Folders

- `src/session`: creates a live session
- `src/point`: finds things in a frame
- `src/sketch, object`: asks for drawings and 3D scenes
- `src/check, photo`: checks a step and reads a photo
- `src/provider`: shared request rules

## Read first

- `src/session/factory.ts`
- `src/point/point.ts`

## May import

`@ovr/contracts`, `@ovr/observability`, `@ovr/gemini` and `@ovr/openai`.

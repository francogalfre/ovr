# Design

The visual system and the voice. Read it before any UI, copy, image, README or pull request text.

## Idea

Ovr draws on top of reality. The logo, the interface and the marks are the same shape: a ring of light around the thing that matters. Everything else stays quiet so the marks are the loudest thing on the screen.

## Logo

A total solar eclipse: a black disc, a white corona with many thin rays, a fine grain and cyan accents at the rim. The files live in [`branding/`](../branding/README.md).

- The full logo is used from 180 px up: README, social cards, splash screens, installed app icon.
- The flat mark (a solid ring with sixteen short rays, no grain) is used below that and wherever one colour is required: favicon, embroidery, stickers.
- The cyan of the corona belongs to the logo only. It is not an interface colour and it is never used for marks.

Never: a tesseract, an eye, a robot, a purple gradient.

## Palette

| role | name | hex | use |
| --- | --- | --- | --- |
| background | Umbra | `#0B0B0F` | Backgrounds, the disc of the logo |
| text | Corona | `#F4F1EA` | Text, the ring of the logo, primary buttons |
| mark | Signal | `#D9FF3F` | Only what Ovr draws on the camera. It must read on wood, metal, skin and a kitchen |
| secondary | Gris | `#8B8B95` | Secondary text, borders |
| verified | OK | `#4BE38A` | A step that passed its check |
| wrong | Error | `#FF5A4E` | A step done wrong, a mark on a problem |

Rules:

- Dark by default. Color is rare.
- Signal is reserved for marks. No button, link or badge is Signal.
- OK and Error only mean a step result.
- No purple. It gets lost in real shadows and half the industry uses it.

The tokens live in `applications/web/src/styles/global.css` as Tailwind theme variables. Never hardcode a hex in a component.

## Typography

- Interface and web: Geist Sans and Geist Mono. Step numbers, timers and counts are in Geist Mono.
- Landing headlines: Instrument Serif in italic, one sentence per screen.
- Sentence case. No all-caps labels.

## Marks on the camera

- Ring: around an object to touch. Default mark.
- Arrow: a direction or a movement ("turn this way").
- Label: a short name next to a mark, the letter of the manual when there is one.
- Path: the trajectory of a movement.
- A mark has a 2 px dark outline so it reads on bright surfaces.
- Marks fade out when tracking is lost. They never jump to a wrong place.

## Interface

- The camera fills the screen. Controls sit on top of it, few and large.
- One primary action per screen: the microphone button, centered at the bottom.
- A visible indicator shows when audio or a frame is leaving the device.
- No gradients, glow, glassmorphism, or icons inside colored tiles.

## Voice

Ovr talks like a friend who knows how to do it and has busy hands.

- Three to eight words per sentence, friendly imperative, always pointing.
- Examples: "Ese no. El de al lado." "Girá hasta que haga clic." "Listo. Paso 4."
- Never paragraphs, never "great question", no exclamation marks in text.
- When unsure, say so and ask.

## Taglines

- Main, English: "Don't tell me. Show me."
- Alternative: "Every manual, alive."
- Spanish: "No te lo explica. Te lo muestra."

## Writing for this repository

- README, documentation and pull requests are calm and precise: numbers instead of adjectives, no emojis, no exclamation marks.
- Never the em dash character.

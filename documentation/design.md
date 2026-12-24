# Design

The visual system and the voice. Read it before any UI, copy, image, README or pull request text.

## Idea

Ovr draws on top of reality. The logo, the interface and the marks are the same shape: a ring of light around the thing that matters. Marks and drawings are clean thin lines, white first.

## Logo

A total solar eclipse: a black disc, a white corona with many thin rays, a fine grain and cyan accents at the rim. The files live in [`branding/`](../branding/README.md).

- The full logo is used from 180 px up: README, social cards, splash screens, installed app icon.
- The flat mark (a solid ring with sixteen short rays, no grain) is used below that and wherever one colour is required: favicon, embroidery, stickers.
- The cyan of the corona belongs to the logo only. It is not an interface colour and it is never used for marks.

Never: a tesseract, an eye, a robot, a purple gradient.

## Palette

| role | name | hex | use |
| --- | --- | --- | --- |
| background | Umbra | `#0B0B0F` | Backgrounds, the disc of the logo, the outline and label backdrop of marks |
| text | Corona | `#F4F1EA` | Text, the ring of the logo, primary buttons |
| secondary | Gris | `#8B8B95` | Secondary text, borders |
| verified | OK | `#4BE38A` | A step that passed its check |
| wrong | Error | `#FF5A4E` | A step done wrong |

Ink is what Ovr draws on the camera:

| ink | hex |
| --- | --- |
| white (default) | `#FFFFFF` |
| yellow | `#FFD84D` |
| orange | `#FF9F45` |
| red (also every error mark) | `#FF5A4E` |
| green | `#5FD38D` |
| blue | `#5AB0FF` |
| pink | `#FF8FB8` |
| brown | `#C08A5B` |
| gray (3D solids) | `#B9BCC2` |
| black (3D solids) | `#2B2D33` |

Rules:

- Dark by default. Color is rare.
- One marked object is white. Each further object on screen gets its own ink, in this order: yellow, blue, green, pink, orange. Every mark of an object, its label included, has that ink for its whole life. An ink repeats only when all are in use. Red is never chosen, it means error. The user can ask for any ink. In a sketch, another ink appears when the user asks for it or when a small accent helps recognize it, at most two inks per drawing.
- Ink colors belong to the camera. No button, link or badge uses them.
- OK and Error only mean a step result.
- No purple. It gets lost in real shadows and half the industry uses it.

The tokens live in `applications/web/src/styles/global.css` as Tailwind theme variables. Never hardcode a hex in a component.

## Typography

- Interface and web: Geist Sans and Geist Mono. Step numbers, timers and counts are in Geist Mono.
- Landing headlines: Instrument Serif in italic, one sentence per screen.
- Sentence case. No all-caps labels.

## Marks on the camera

- Corners: four rounded brackets around an object, the default mark. They sit 6 px outside its box, each arm 22 percent of the shorter side between 10 and 28 px, radius up to 8 px, 2 px line. They move, grow and turn with the object; a turn under 2 degrees is ignored and a larger one eases in 160 ms. A name above them stays horizontal.
- Arrow: points at a small thing, such as a key, or shows a movement from one thing to another. Pointing at one thing it is straight, 64 to 96 px long, comes from the side with room (from above and a bit to the side first), never from outside the screen or across its label, and stops 4 px from the box. Its head is a solid triangle with slightly rounded joins, 12 px long and 10 px wide, down to 8 px on very short arrows, and the line ends at its base.
- Ring: only around a tiny round part, or when the user asks for a circle.
- Outline: only when the user asks for the contour or the silhouette. A closed curve 3 px outside the contour of a real object, smoothed so it has no kinks or tiny zigzags, with an optional name above it. It answers about that object.
- Label: a short name next to a mark, the letter of the manual when there is one. A small pill, Umbra at 70 percent, white text (red for an error), weight 500, 15 px.
- Path: the trajectory of a movement.
- Sketch: a minimalist line icon of something the camera does not show, with its name under it. Several sketches sit in an even grid inside the visible frame.
- Diagram: rounded boxes on the label backdrop (Umbra at 70 percent) with a 1 px white border, a white label and a dimmer detail line, so text reads over any camera image. Text is 13 to 18 px and never mirrored. Links are 1.5 px white lines from border to border with one small solid arrowhead: the tip touches the box and the line stops at its base. Link labels sit beside the line and never cover a box. Boxes draw in by layer, then links, in under 900 ms, and reduced motion shows it at once.
- 3D object: rounded solids in their real colors and materials under soft light with reflections, seen slightly from above (more for flat things), with a soft contact shadow and a turn of about ten seconds that starts from a three quarter view. Its label is the sketch label. No glow. Reduced motion holds it still. Marks always stay above it. While it is built, three small dots sit at its place (an ellipsis on a target), with no animation of their own. If it fails after Ovr already answered, the dots go and the caption says which one.
- Lines of ring, arrow and outline are 1.75 px, corners 2 px. A freeform line or path can end in the arrow head. Freeform shapes and sketches are 2.5 px (thin 1.5, thick 4). All have round ends and a quiet outline: 0.75 px of Umbra at 55 percent on each side, so white reads on white.
- No glow and no pulse. A mark draws in once and fades out.
- A mark whose object is not found for half a second fades out in 200 ms and comes back when it is found. A shorter blur or a passing hand changes nothing. Marks never jump to a wrong place.

## Interface

- The camera fills the screen. Controls sit on top of it, few and large.
- One primary action per screen: the talk button, centered at the bottom. It shows a microphone before a session and a stop square during one.
- A smaller mute button sits beside it while the microphone is live.
- On phones that can run it, a small cube button on the left turns room mode on. A short notice says to move the phone slowly until a surface is found, or that the place was lost.
- A visible indicator shows when audio or a frame is leaving the device.
- No gradients, glow, glassmorphism, or icons inside colored tiles.

## Screens and panels

The key screen, the settings sheet and the memory panel share one rhythm.

- Controls (buttons, fields, segmented choices) are pills. Surfaces (sheet, panel, dialog, open disclosure) have a 16 px radius.
- Borders are 1 px Gris at 50 percent, dividers Gris at 25 percent. A field to type in has a solid Gris border.
- Screen and dialog titles are 20 px medium, everything else 14 px. Fields are 16 px on touch.
- Spacing steps are 4, 8, 12 and 16 px, plus 32 px under the masthead on wide screens. Inputs and the main button are 48 px tall.
- On a phone the main button is in view without scrolling at 375x667, with room left for the browser bars.
- Long notes about data and cost sit behind a disclosure above the button they concern. Its summary line says the catch, never only the reassuring part.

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

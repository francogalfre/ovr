# Design

The visual system and the voice. Read it before any UI, copy, image, README or pull request text.

## Idea

Ovr draws on top of reality. The logo, the interface and the marks are the same shape: a ring of light around the thing that matters. Marks and drawings are clean thin lines, white first.

## Logo

A total solar eclipse: a black disc, a white corona with many thin rays, a fine grain and cyan accents at the rim. The files live in [`branding/`](../branding/README.md).

- The full grained logo is used on the home screen and from 180 px up: README, social cards, splash screens, installed app icon. The app serves it as a transparent WebP of 416 px built from `branding/dark/transparent.png`, with an empty alt because the title follows; its disc is Umbra and blends into the background with no square edge.
- The flat mark (a solid ring with sixteen short rays, no grain) is used below that and wherever one colour is required: favicon, embroidery, stickers.
- The cyan of the corona belongs to the logo only. It is not an interface colour and it is never used for marks.

### Logo sizes

- Home logo: 128 px on phones shorter than 740 px, 184 px on phones 740 px or taller, and 208 px from 640 px wide.
- Installed icons come from `branding/icons` at 192, 512, 512 maskable and 180 touch; the manifest points to WebP copies so the files fit their budget without changing the look.

Never: a tesseract, an eye, a robot, a purple gradient.

## Palette

| role | name | hex | use |
| --- | --- | --- | --- |
| background | Umbra | `#0B0B0F` | Backgrounds, the disc of the logo, the outline and label backdrop of marks |
| text | Corona | `#F4F1EA` | Text, the ring of the logo, primary buttons |
| secondary | Gris | `#8B8B95` | Secondary text, borders (5.8:1 on Umbra) |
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

The tokens live in `packages/ui/src/styles/global.css` as Tailwind theme variables. Never hardcode a hex in a component.

## Typography

- Interface and web: Geist Sans and Geist Mono only, self hosted. Step numbers, timers and counts are in Geist Mono.
- No serif in the interface.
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
- Ghost hands: frosted white hands with traced edges, nails and knuckle creases, a dark halo and a soft shadow on the thing, fading out at the forearm, sized from the thing. Fingers behind the thing fade. They approach, close, do the movement, release and loop. Screwdriver, spoon, peg and knife appear when the movement needs them. A thin white arrow shows the way for turn, screw, push, pull, slide, lift and place; pushing into a thing tapers it in perspective. A press opens a thin white ring where the finger lands. No text, no glow. Reduced motion shows three still poses that cross fade. They last 30 seconds, or as long as their task step.
- Lines of ring, arrow and outline are 1.75 px, corners 2 px. A freeform line or path can end in the arrow head. Freeform shapes and sketches are 2.5 px (thin 1.5, thick 4). All have round ends and a quiet outline: 0.75 px of Umbra at 55 percent on each side, so white reads on white.
- No glow and no pulse. A mark draws in once and fades out.
- A mark whose object is not found for half a second fades out in 200 ms and comes back when it is found. A shorter blur or a passing hand changes nothing. Marks never jump to a wrong place.

## Interface

- The camera fills the screen. Controls sit on top of it, few and large.
- The camera screen has only two controls at the bottom, mute the microphone and flip the camera (56 px, Umbra at 70 percent, Corona icon, no border, 24 px apart; muted is Corona with an Umbra icon), and a close button at the top (a 32 px circle in a 44 px target) that ends the conversation and goes back home. While talking it shows no provider choice, settings, room button, transcript or other text.
- Text appears only for errors, the offline line and one notice at a time, gone after 6 seconds. A failed or dropped conversation shows its reason and a 48 px "Reintentar" or "Try again" button. A paused camera resumes with a tap on the image.
- Room mode has no control and no message: on a supported phone it is on, and elsewhere the screen is the same with the normal camera. A sketch placed on a spot stays there as a flat panel with the same ink, size and label, facing the user as they stood when it was made.
- A visible indicator shows when audio or a frame is leaving the device: a 6 px Corona dot on a small Umbra disc over the buttons, at 40 percent while the video is paused, absent when nothing leaves. While connecting it gives way to three small dots.
- No gradients, glow, glassmorphism, or icons inside colored tiles.
- No animation other than a 200 ms fade of the screen, the live dot growing softly while Ovr speaks and the 150 ms state change of a control. Reduced motion removes the first two and the press scale.

## Screens and panels

Home is one centered column, at most 320 px wide, with 24 px side padding, safe areas and Umbra background. It is vertically centered in the dynamic viewport height and has no header bar, cards, section borders or language control on screen. From top to bottom:

- The full grained logo with an empty alt, followed 16 px later by the title "Ovr" as h1: 24 px, weight 500, letter spacing -0.02em.
- One 14 px Gris sentence, 8 px below, centered, at most two lines. Spanish: "Apuntá la cámara y preguntá. Ovr te dibuja qué hacer." English: "Point your camera and ask. Ovr draws what to do."
- After 32 px, one 48 px pill as wide as the column with a 1 px Gris border at 50 percent and two equal halves: Gemini and GPT. Text is 14 px, centered in each half, Gris for the unselected one; the selected half is filled with Corona at 12 percent, inset 3 px inside the border, with Corona text. The language choice in the options sheet uses the same pill.
- The tagline uses `text-wrap: balance` so no line is a single word at 390, 375 or 1280 px.
- After 12 px, a 48 px key field pill with a visually hidden label, password type, 16 px text (iOS zooms a field under 16 px), a 14 px placeholder for the provider and 20 px side padding. Under it, centered, an error line when there is one and, while the key is being entered, a quiet 12 px link with a small outward arrow, "Conseguir una clave de Gemini" or "Get a Gemini key" (OpenAI for GPT), that opens the provider key page in a new tab. Once something is typed, an off-by-default checkbox "Recordar en este dispositivo" or "Remember on this device" follows the link.
- After 16 px, a 48 px pill button with 14 px text, "Empezar" or "Start". Without a key it is Corona at 12 percent with Corona text at 60 percent, 5.7:1 contrast; with a key it is full Corona with Umbra text. It stays focusable and explains in one short line under the field if pressed without a key.
- After 24 px, one 12 px Gris line that is itself a button opening the options sheet. It always states the catch of the chosen provider, then "Más" or "More" in Corona at weight 500: Gemini "Gratis: Google puede usar lo que enviás. +18." or "Free: Google may use what you send. 18+."; OpenAI "OpenAI te cobra por minuto." or "OpenAI charges you per minute."
- Offline shows one short line above the button. With a key held, stored or in memory, the field gives way to "Empezar" and a small "Cambiar clave" under it. A stored task resumes as before and appears in the memory panel.

The options sheet is a native dialog: a bottom sheet on phones, a centered 448 px dialog on wide screens, 16 px radius, 24 px side padding, rows of 48 px and no explanatory paragraphs except the data and cost notice, which is a disclosure. It holds the language, the full data and cost notice for both providers, memory, feedback, forget keys, the diagnostics export only with `?debug=1`, and one quiet line that credits the XR Engine and links to its license. Nothing else.

- Controls (buttons, fields, segmented choices) are pills. Surfaces (sheet, panel, dialog, open disclosure) have a 16 px radius.
- Borders are 1 px Gris at 50 percent, dividers Gris at 25 percent. A field to type in has a solid Gris border.
- Dialog titles are 16 px medium, buttons and rows 14 px, secondary text (notes, hints, links, small buttons) 12 px. Fields are 16 px.
- Spacing steps are multiples of 4 px: 8, 12, 16, 24 and 32. Inputs, the provider pill and the main button are 48 px tall.
- Nothing is underlined. A link or text button is known by its place, a color change and its focus outline; next to plain text it also differs in weight or has an outward arrow.
- Every button and link shares one 150 ms transition (color, background, border, opacity, scale), a hover only on devices that hover, a darker or lighter pressed state, a scale of 0.98 on press that reduced motion removes, and a Corona focus outline. A disabled control has no hover. The classes live in `packages/ui/src/button`.
- On a phone the home column fits without scrolling at 375x667 and 390x844, in Spanish and English. With the offline line, an error and the remember line together there is no height to spare at 375x667.
- Every control has an accessible name, a visible focus outline and a target of at least 44 px on touch screens, 32 px with a mouse.

## Voice

Ovr talks like a friend who knows how to do it and has busy hands.

- Three to eight words per sentence, friendly imperative, always pointing.
- Examples: "Ese no. El de al lado." "Girá hasta que haga clic." "Listo. Paso 4."
- Never paragraphs, never "great question", no exclamation marks in text.
- When unsure, say so and ask.

## How Ovr talks about itself

The promise, on the link preview, README, manifest and context: "El copiloto que te dibuja qué hacer." and "The copilot that draws what to do." The home line and the page description say how: point the camera and ask.

- Each language is written on its own, not translated. Spanish is Rioplatense.
- Say: copiloto, dibuja, marca, señala, preguntá, mostrale, cámara. copilot, draw, mark, point, ask, show, camera.
- Name the thing: the screw, the knob, the key. Not "objects" or "content".
- Avoid: AI, assistant, revolutionary, seamless, unlock, smart, magic, vision, multimodal, pairs of opposites, exclamation marks.

A picture shows:

- A real photo of an everyday task, license recorded and credited, no readable personal data, no faces.
- Marks rendered by `packages/drawing/src/overlay`, never redrawn by hand, on the exact part.
- At most two marks, white and one ink. No invented interface. It says that the marks were placed on a photo.

Not claimed until tried on a real phone with a real model:

- Checking steps, reading a manual photo, keeping 3D objects in the room, memory, finding things.
- Anything about OpenAI, speed, accuracy or how well marks follow.
- Pointing arrows: tried only in headless Chrome. Corners: also one live Gemini session in headless Chrome (2026-12-24), never on a phone.
- That it is free: the Gemini free tier is small and has age and region limits.

## Writing for this repository

- README, documentation and pull requests are calm and precise: numbers instead of adjectives, no emojis, no exclamation marks.
- Never the em dash character.

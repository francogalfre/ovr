# Pointing test set

Fixed photos with hand marked points and boxes to choose the pointing model and measure changes.

## Contents

- `photos/`: JPEG photos at most 1280 px, with no EXIF location data.
- `cases.json`: one entry per marked object, normalized from 0 to 1000.
- `schema.ts`: Zod schema for `cases.json`.
- `tests/schema.test.ts`: validates the schema and the committed cases.
- `marker.html`: local labeling tool. Open it in a browser, no server or build needed.

## Licence

All photos in `photos/` are dedicated to the public domain under CC0 1.0 Universal:
https://creativecommons.org/publicdomain/zero/1.0/

## Photo rules

- Half assembled flat pack furniture and its hardware: screws, dowels, cam locks, Allen keys.
- No people, no faces, no documents, no addresses or other private details.
- Sharp, well lit, with the object clearly visible.
- At most 1280 px on the longest side. Keep the whole folder under 15 MB.
- Use one lowercase word for each file name, for example `bolt.jpg`.
- No EXIF GPS data.

## Take the photos

1. Take the photo close enough that the hardware is sharp and easy to point to.
2. Check the image for people, faces, documents or anything private before moving it.
3. Put the original photo in a temporary folder outside the repository.

## Resize and strip EXIF GPS

With ImageMagick, resize to at most 1280 px and strip metadata:

```sh
magick input.jpg -resize '1280x1280>' -strip -quality 80 photos/bolt.jpg
```

With exiftool, remove all GPS tags from an existing file:

```sh
exiftool -gps:all= -overwrite_original photos/bolt.jpg
```

Check that no GPS tags remain. The command must print nothing:

```sh
exiftool -gps:all photos/
```

Check the folder size:

```sh
du -sh applications/edge/evaluation/pointing
```

## Label the photos

1. Open `applications/edge/evaluation/pointing/marker.html` in a browser.
2. Load a photo from `photos/`.
3. Click the object to place the point and draw its radius.
4. Drag around the object to draw its box.
5. Type a short label, for example `the short cam lock`, and press `Add case`.
6. Repeat for each marked object and each photo.
7. Press `Export cases.json` and merge the new entries into `cases.json`.

Each case has this shape:

```json
{
  "photo": "bolt.jpg",
  "label": "the short cam lock",
  "point": [250, 500],
  "radius": 40,
  "box": [100, 300, 400, 700]
}
```

- `photo`: file name in `photos/`, one lowercase word ending in `.jpg`.
- `label`: short name of the object.
- `point`: `[y, x]` of the object, from 0 to 1000.
- `radius`: positive radius around the point, in the same 0 to 1000 units.
- `box`: `[ymin, xmin, ymax, xmax]` around the whole object, from 0 to 1000, with minimum below maximum and the point inside.

## Run the checks

```sh
bun test applications/edge/evaluation/pointing
```

import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";
import { SKETCH_VIEW_BOX_SIZE } from "@ovr/contracts/sketch/schema";

const EXAMPLE_ANSWER = JSON.stringify({
  drawings: [
    {
      index: 0,
      strokes: [
        {
          path: "M50 30 C30 18 10 32 10 55 C10 78 28 94 50 94 C72 94 90 78 90 55 C90 32 70 18 50 30 Z",
          color: "white",
        },
        { path: "M50 30 Q49 16 58 7", color: "green" },
        { path: "M50 29 Q37 15 22 20 Q32 34 50 29", color: "green" },
        { path: "M24 52 Q23 68 34 78", color: "white" },
      ],
    },
  ],
});

export function buildSketchPrompt(subjects: readonly string[]): string {
  return [
    "You are an expert icon designer. Draw one minimalist line icon for each subject below, in the style of Lucide or Feather.",
    `Each icon is SVG path data in a square viewBox from 0 0 to ${SKETCH_VIEW_BOX_SIZE} ${SKETCH_VIEW_BOX_SIZE}. Center it and fill the box, leaving a margin of about 6.`,
    "Use 3 to 10 strokes per icon, one path each. Prefer smooth curves (C, Q and A commands). Each path starts with M.",
    "Stroke only: no fills, no letters, no words, no transforms. Keep one style and one visual weight across all icons.",
    "Draw the silhouette first, then the two or three details that make the subject recognizable.",
    `Colors: ${FIGURE_COLORS.join(", ")}. Use white by default. Use another color only when the subject asks for it or when one small accent helps recognition, such as a green leaf on a red tomato. At most two colors per icon.`,
    "Answer with one entry per subject, using the number of the subject as its index.",
    `Example answer for the subject "a tomato": ${EXAMPLE_ANSWER}`,
    "Subjects:",
    ...subjects.map((subject, index) => `${index}. ${subject}`),
  ].join("\n");
}

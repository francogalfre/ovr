import type { ClosablePicture, SegmentationCommand, SegmentationTools } from "@/contour/schema";

export async function answerCommand<Picture extends ClosablePicture>(
  { id, image, targets }: SegmentationCommand,
  tools: SegmentationTools<Picture>,
): Promise<void> {
  let picture: Picture | null = null;

  try {
    picture = await tools.decodePicture(image);

    for (const target of targets) {
      tools.reply({ kind: "outline", id, outline: tools.cutTarget(picture, target) });
    }
  } catch {
    tools.reply({ kind: "failed", id });
  } finally {
    picture?.close();
  }
}

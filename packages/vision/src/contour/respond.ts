import type {
  ClosablePicture,
  CutAnswer,
  SegmentationCommand,
  SegmentationResponse,
  SegmentationTools,
} from "@ovr/vision/contour/schema";

export async function answerCommand<Picture extends ClosablePicture>(
  { id, image, targets }: SegmentationCommand,
  tools: SegmentationTools<Picture>,
): Promise<void> {
  let picture: Picture | null = null;

  try {
    picture = await tools.decodePicture(image);

    for (const target of targets) {
      const answer = tools.cutTarget(picture, target);

      tools.reply(toResponse(id, answer));
    }
  } catch {
    tools.reply({ kind: "failed", id });
  } finally {
    picture?.close();
  }
}

function toResponse(id: number, answer: CutAnswer): SegmentationResponse {
  if (answer.reason === undefined) {
    return { kind: "outline", id, outline: answer.outline };
  }

  return { kind: "outline", id, outline: answer.outline, reason: answer.reason };
}

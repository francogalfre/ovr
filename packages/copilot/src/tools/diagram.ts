import { DiagramArgumentsSchema } from "@ovr/contracts/diagram/schema";
import type { DiagramArguments } from "@ovr/contracts/diagram/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";
import { removeScreenPictures } from "@ovr/drawing/screen/pictures";

const INVALID_ARGUMENTS_MESSAGE =
  "Diagram arguments are invalid. Send two to eight nodes, each with id and label, and links between their ids.";

export function answerDiagramToolCall(
  toolCall: LiveToolCall,
  drawingStore: DrawingStore,
): LiveToolOutput {
  const parsedArguments = DiagramArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  showDiagram(toolCall.callId, parsedArguments.data, drawingStore);

  return describeDiagram(parsedArguments.data);
}

function showDiagram(
  callId: string,
  { diagram }: DiagramArguments,
  drawingStore: DrawingStore,
): void {
  const id = `${callId}-diagram`;

  removeScreenPictures(drawingStore);
  drawingStore.addDrawing({ id, kind: "diagram", style: "normal", target: "diagram", diagram });
  drawingStore.keepDrawing(id);
}

function describeDiagram({
  diagram,
  droppedNodes,
  droppedLinks,
}: DiagramArguments): LiveToolOutput {
  return {
    drawn: diagram.nodes.map((node) => node.label),
    linkCount: diagram.links.length,
    missing: [...droppedNodes, ...droppedLinks],
  };
}

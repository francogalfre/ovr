import { GoogleGenAI, Modality } from "@google/genai";
import type {
  FunctionDeclaration,
  GoogleGenAIOptions,
  LiveConnectConfig,
  LiveServerMessage,
  Session,
} from "@google/genai";

import type { LiveToolDefinition } from "@/live/contract";
import {
  GEMINI_API_VERSION,
  GEMINI_AUDIO_INPUT_MIME_TYPE,
  GEMINI_CONNECTION_ERROR_MESSAGE,
  GEMINI_VIDEO_MIME_TYPE,
} from "@/live/gemini/limits";
import { GeminiServerMessageSchema } from "@/live/gemini/schema";
import type {
  GeminiClient,
  GeminiClientCallbacks,
  GeminiConnectParameters,
  GeminiSession,
} from "@/live/gemini/schema";

export function buildGoogleGenAIOptions(apiKey: string): GoogleGenAIOptions {
  return {
    apiKey,
    httpOptions: { apiVersion: GEMINI_API_VERSION },
  };
}

function buildFunctionDeclarations(tools: readonly LiveToolDefinition[]): FunctionDeclaration[] {
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parametersJsonSchema: tool.parameters,
  }));
}

export function buildGeminiConfig(
  systemInstruction: string,
  tools: readonly LiveToolDefinition[],
): LiveConnectConfig {
  const config: LiveConnectConfig = {
    responseModalities: [Modality.AUDIO],
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    systemInstruction: { parts: [{ text: systemInstruction }] },
  };

  if (tools.length > 0) {
    config.tools = [{ functionDeclarations: buildFunctionDeclarations(tools) }];
  }

  return config;
}

function parseServerMessage(message: LiveServerMessage, callbacks: GeminiClientCallbacks): void {
  const parsed = GeminiServerMessageSchema.safeParse(message);

  if (!parsed.success) {
    callbacks.onError(`Invalid Gemini update: ${parsed.error.message}`);
    return;
  }

  callbacks.onMessage(parsed.data);
}

function wrapSession(session: Session): GeminiSession {
  return {
    sendAudio(base64Pcm) {
      session.sendRealtimeInput({
        audio: { data: base64Pcm, mimeType: GEMINI_AUDIO_INPUT_MIME_TYPE },
      });
    },
    sendVideo(base64Jpeg) {
      session.sendRealtimeInput({
        video: { data: base64Jpeg, mimeType: GEMINI_VIDEO_MIME_TYPE },
      });
    },
    sendContext(text) {
      session.sendClientContent({
        turns: [{ role: "user", parts: [{ text }] }],
        turnComplete: false,
      });
    },
    respondToTool(callId, name, output) {
      session.sendToolResponse({
        functionResponses: [{ id: callId, name, response: output }],
      });
    },
    close() {
      session.close();
    },
  };
}

function connectGemini(
  ai: GoogleGenAI,
  parameters: GeminiConnectParameters,
): Promise<GeminiSession> {
  return ai.live
    .connect({
      model: parameters.model,
      config: buildGeminiConfig(parameters.systemInstruction, parameters.tools),
      callbacks: {
        onmessage(message) {
          parseServerMessage(message, parameters.callbacks);
        },
        onerror(event) {
          const message =
            event.message.length > 0 ? event.message : GEMINI_CONNECTION_ERROR_MESSAGE;

          parameters.callbacks.onError(message);
        },
        onclose(event) {
          parameters.callbacks.onClose(event.code, event.reason);
        },
      },
    })
    .then(wrapSession);
}

export function createGeminiClient(apiKey: string): GeminiClient {
  const ai = new GoogleGenAI(buildGoogleGenAIOptions(apiKey));

  return {
    connect(parameters) {
      return connectGemini(ai, parameters);
    },
  };
}

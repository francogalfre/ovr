import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SessionControls } from "@/session/controls";
import type { SessionControlsProps } from "@/session/controls";

function renderControls(overrides: Partial<SessionControlsProps> = {}): string {
  return renderToStaticMarkup(
    createElement(SessionControls, {
      state: "idle",
      caption: "",
      isCameraEnabled: false,
      hasCamera: true,
      isOnline: true,
      language: "es-AR",
      provider: "gemini",
      onToggleListening: () => {},
      onToggleCamera: () => {},
      ...overrides,
    }),
  );
}

describe("SessionControls", () => {
  test("renders idle controls with accessible labels and large targets", () => {
    const markup = renderControls();

    expect(markup).toContain('aria-label="Iniciar conversación"');
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).toContain('aria-label="Compartir cámara"');
    expect(markup).toContain("Tocá el micrófono para hablar.");
    expect(markup).toContain("size-20");
    expect(markup).toContain("size-12");
    expect(markup).toContain("focus-visible:outline");
    expect(markup).toContain('type="button"');
  });

  test("shows connecting state and allows canceling the connection", () => {
    const markup = renderControls({ state: "connecting" });

    expect(markup).toContain('aria-label="Cancelar conexión"');
    expect(markup).not.toContain('disabled=""');
    expect(markup).toContain("Conectando.");
  });

  test("shows listening state as pressed and renders the live caption", () => {
    const markup = renderControls({
      state: "listening",
      caption: "Girá hasta que haga clic.",
    });

    expect(markup).toContain('aria-label="Terminar conversación"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Girá hasta que haga clic.");
    expect(markup).not.toContain("Tocá el micrófono para hablar.");
  });

  test("shows speaking state with an empty-caption placeholder", () => {
    const markup = renderControls({ state: "speaking" });

    expect(markup).toContain('aria-label="Terminar conversación"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Ovr está hablando.");
  });

  test("shows error state as retryable", () => {
    const markup = renderControls({
      state: "error",
      caption: "Permití el acceso al micrófono e intentá de nuevo.",
    });

    expect(markup).toContain('aria-label="Intentar de nuevo"');
    expect(markup).toContain("Permití el acceso al micrófono e intentá de nuevo.");
    expect(markup).not.toContain('disabled=""');
  });

  test("shows the offline message and disables starting a session", () => {
    const markup = renderControls({ isOnline: false, provider: "openai" });

    expect(markup).toContain("Sin conexión. Ovr necesita internet para hablar con OpenAI.");
    expect(markup).toContain('aria-label="Iniciar conversación"');
    expect(markup).toContain('disabled=""');
  });

  test("keeps stopping an active session available while offline", () => {
    const markup = renderControls({ isOnline: false, state: "listening" });

    expect(markup).toContain("Sin conexión. Ovr necesita internet para hablar con Gemini.");
    expect(markup).not.toContain('disabled=""');
  });

  test("reflects the camera state on the camera toggle", () => {
    const enabledMarkup = renderControls({ isCameraEnabled: true });
    const disabledMarkup = renderControls({ isCameraEnabled: false });

    expect(enabledMarkup).toContain('aria-label="Dejar de compartir cámara"');
    expect(enabledMarkup).toContain('aria-pressed="true"');
    expect(enabledMarkup).not.toContain("M4 4l16 16");
    expect(disabledMarkup).toContain('aria-label="Compartir cámara"');
    expect(disabledMarkup).toContain('aria-pressed="false"');
    expect(disabledMarkup).toContain("M4 4l16 16");
  });
});

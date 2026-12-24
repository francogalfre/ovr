import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SessionControls } from "@/session/controls";
import type { SessionControlsProps } from "@/session/controls";

function renderControls(overrides: Partial<SessionControlsProps> = {}): string {
  return renderToStaticMarkup(
    createElement(SessionControls, {
      state: "listening",
      error: "",
      isCameraEnabled: true,
      isCameraStarting: false,
      canSwitchCamera: false,
      isMuted: false,
      isOnline: true,
      language: "es-AR",
      provider: "gemini",
      onToggleMute: () => {},
      onSwitchCamera: () => {},
      ...overrides,
    }),
  );
}

describe("SessionControls", () => {
  test("renders only mute and flip as bottom controls with accessible labels and large targets", () => {
    const markup = renderControls({ canSwitchCamera: true });

    expect(markup).toContain('aria-label="Silenciar micrófono"');
    expect(markup).toContain('aria-label="Cambiar de cámara"');
    expect(markup).toContain("size-12");
    expect(markup).toContain("focus-visible:outline");
    expect(markup).toContain('type="button"');
    expect(markup).not.toContain("Iniciar conversación");
    expect(markup).not.toContain("Terminar conversación");
    expect(markup).not.toContain("Compartir cámara");
    expect(markup).not.toContain("Dejar las cosas en la sala");
    expect(markup).not.toContain("Ajustes");
  });

  test("shows mute only while a session is active", () => {
    expect(renderControls({ state: "idle" })).not.toContain("Silenciar micrófono");
    expect(renderControls({ state: "connecting" })).toContain("Silenciar micrófono");
    expect(renderControls({ state: "error" })).not.toContain("Silenciar micrófono");
  });

  test("shows the muted state on the mute button", () => {
    const markup = renderControls({ isMuted: true });

    expect(markup).toContain('aria-label="Activar micrófono"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).not.toContain("seguir cobrando");
  });

  test("keeps the screen free of status text while talking", () => {
    const markup = renderControls({ state: "speaking" });

    expect(markup).not.toContain("Ovr está hablando.");
    expect(markup).not.toContain("Conectando.");
    expect(markup).not.toContain("Te escucho.");
    expect(markup).not.toContain("Silenciar micrófono.");
  });

  test("shows only error text in the live region", () => {
    const markup = renderControls({
      state: "error",
      error: "La clave no es válida. Olvidala y pegá una nueva.",
    });

    expect(markup).toContain("La clave no es válida. Olvidala y pegá una nueva.");
    expect(markup).toContain('aria-live="polite"');
  });

  test("shows the offline message as an error", () => {
    const markup = renderControls({ isOnline: false, provider: "openai" });

    expect(markup).toContain("Sin conexión. Ovr necesita internet.");
    expect(markup).toContain('aria-label="Silenciar micrófono"');
  });

  test("offers the camera switch only with more than one camera", () => {
    expect(renderControls()).not.toContain("Cambiar de cámara");
    expect(renderControls({ canSwitchCamera: true })).toContain('aria-label="Cambiar de cámara"');
  });

  test("disables the camera switch while the camera is starting", () => {
    const markup = renderControls({ canSwitchCamera: true, isCameraStarting: true });

    expect(markup).toContain('aria-label="Cambiar de cámara" disabled=""');
  });
});

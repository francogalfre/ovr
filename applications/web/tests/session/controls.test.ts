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
      notice: "",
      isSendingVideo: true,
      isCameraPaused: false,
      isCameraEnabled: true,
      isCameraStarting: false,
      canSwitchCamera: false,
      isMuted: false,
      isOnline: true,
      language: "es-AR",
      provider: "gemini",
      onToggleMute: () => {},
      onSwitchCamera: () => {},
      onRetry: () => {},
      ...overrides,
    }),
  );
}

describe("SessionControls", () => {
  test("renders only mute and flip as bottom controls with accessible labels and large targets", () => {
    const markup = renderControls({ canSwitchCamera: true });

    expect(markup).toContain('aria-label="Silenciar micrófono"');
    expect(markup).toContain('aria-label="Cambiar de cámara"');
    expect(markup).toContain("size-14");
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

  test("shows three dots with a status while connecting", () => {
    const markup = renderControls({ state: "connecting" });

    expect(markup).toContain('role="status"');
    expect(markup).toContain("Conectando.");
    expect(markup).not.toContain("recibiendo audio o video");
  });

  test("shows the live dot only while something leaves the device", () => {
    const label = "Ovr está recibiendo audio o video.";

    expect(renderControls()).toContain(label);
    expect(renderControls({ isMuted: true })).toContain(label);
    expect(renderControls({ isSendingVideo: false })).toContain(label);
    expect(renderControls({ isMuted: true, isSendingVideo: false })).not.toContain(label);
    expect(renderControls({ state: "idle" })).not.toContain(label);
    expect(renderControls({ state: "error" })).not.toContain(label);
  });

  test("moves the dot while Ovr speaks and dims it while the video is paused", () => {
    expect(renderControls()).not.toContain(" voice");
    expect(renderControls({ state: "speaking" })).toContain(" voice");
    expect(renderControls({ isSendingVideo: false, isCameraPaused: true })).toContain(
      "bg-corona/40",
    );
  });

  test("offers a retry under the reason only after a failure", () => {
    const markup = renderControls({ state: "error", error: "Se cortó la conversación." });

    expect(markup.indexOf("Se cortó")).toBeLessThan(markup.indexOf("Reintentar"));
    expect(renderControls()).not.toContain("Reintentar");
  });

  test("shows a notice in the live region, behind an error", () => {
    expect(renderControls({ notice: "Apuntá a una mesa." })).toContain("Apuntá a una mesa.");
    expect(renderControls({ notice: "Apuntá a una mesa.", error: "Falló." })).not.toContain(
      "Apuntá a una mesa.",
    );
  });
});

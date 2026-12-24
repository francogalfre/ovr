import "@ovr/ui/styles/global.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Root } from "@/application/root";
import { memoryStore } from "@ovr/copilot/memory/client";
import { restoreWithin } from "@ovr/copilot/memory/startup";
import { registerOfflineWorker } from "@/offline/register";

const ROOT_ELEMENT_ID = "root";

function mountApplication(): void {
  const rootElement = document.getElementById(ROOT_ELEMENT_ID);

  if (rootElement === null) {
    throw new Error(`Missing #${ROOT_ELEMENT_ID} element in index.html`);
  }

  createRoot(rootElement).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
}

void restoreWithin(memoryStore).then(mountApplication);
registerOfflineWorker();

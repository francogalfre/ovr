import type { ReactElement } from "react";

import { CameraPreview } from "@/camera/preview";

export function Root(): ReactElement {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <CameraPreview />

      <header className="pointer-events-none absolute inset-x-0 top-0 p-6">
        <img src="/icon.svg" alt="Ovr" className="size-9" />
      </header>
    </main>
  );
}

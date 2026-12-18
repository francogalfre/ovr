import type { ReactElement } from "react";

import { CameraPreview } from "@/camera/preview";
import { KeyForgetButton } from "@/key/forget";
import { KeyScreen } from "@/key/screen";
import { keyStore } from "@/key/store";
import { useKey } from "@/key/use";

export function Root(): ReactElement {
  const apiKey = useKey(keyStore);
  const language = navigator.language;

  if (apiKey === null) {
    return <KeyScreen store={keyStore} language={language} />;
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <CameraPreview />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6">
        <img src="/icon.svg" alt="Ovr" className="size-9" />
        <KeyForgetButton store={keyStore} language={language} />
      </header>
    </main>
  );
}

import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { DebugExport } from "@/debug/export";
import type { DebugLogs } from "@/debug/schema";
import { KeyForgetButton } from "@/key/forget";
import type { KeyStore } from "@ovr/contracts/key/schema";
import { LanguageControl } from "@/preference/languages";
import { ProviderControl } from "@/preference/providers";
import type { LanguageChoice } from "@/preference/schema";

export type SessionHeaderProps = {
  provider: Provider;
  language: string;
  keyStore: KeyStore;
  logs: DebugLogs;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function SessionHeader(props: SessionHeaderProps): ReactElement {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-6">
      <img src="/icon.svg" alt="Ovr" className="size-9" />
      <div className="flex flex-wrap items-center justify-end gap-4">
        <ProviderControl
          provider={props.provider}
          language={props.language}
          onProviderChange={props.onProviderChange}
        />
        <LanguageControl language={props.language} onLanguageChange={props.onLanguageChange} />
        <DebugExport logs={props.logs} language={props.language} />
        <KeyForgetButton
          store={props.keyStore}
          provider={props.provider}
          language={props.language}
        />
      </div>
    </header>
  );
}

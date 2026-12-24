import { useState } from "react";
import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { DebugExport } from "@/debug/export";
import type { DebugLogs } from "@/debug/schema";
import { FeedbackLink } from "@/feedback/link";
import { KeyForgetButton } from "@/key/forget";
import type { KeyStore } from "@ovr/contracts/key/schema";
import { MemoryButton } from "@/memory/button";
import type { MemoryPorts } from "@/memory/schema";
import { LanguageControl } from "@/preference/languages";
import { ProviderControl } from "@/preference/providers";
import { RoomCredit } from "@/room/credit";
import type { LanguageChoice } from "@/preference/schema";
import { selectSessionMessages } from "@/session/messages";
import { SettingsButton } from "@/session/settings";

export type SessionHeaderProps = {
  provider: Provider;
  language: string;
  keyStore: KeyStore;
  logs: DebugLogs;
  memory: MemoryPorts;
  hasRoomMode: boolean;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
};

const PANEL_CLASS_NAME =
  "w-64 flex-col items-stretch gap-2 sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-4";

const OPEN_PANEL_CLASS_NAME = `pointer-events-auto flex rounded-2xl border border-gris/50 bg-umbra p-3 ${PANEL_CLASS_NAME} sm:pointer-events-none sm:border-0 sm:bg-transparent sm:p-0`;

export function SessionHeader(props: SessionHeaderProps): ReactElement {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:pt-6 sm:pr-6 sm:pl-6">
      <img src="/icon.svg" alt="Ovr" className="size-9" />
      <div className="flex flex-col items-end gap-2">
        <SettingsButton
          isOpen={isPanelOpen}
          label={selectSessionMessages(props.language).settings}
          onPress={() => setIsPanelOpen(!isPanelOpen)}
        />
        <div className={isPanelOpen ? OPEN_PANEL_CLASS_NAME : `hidden ${PANEL_CLASS_NAME}`}>
          <ProviderControl
            provider={props.provider}
            language={props.language}
            onProviderChange={props.onProviderChange}
          />
          <LanguageControl language={props.language} onLanguageChange={props.onLanguageChange} />
          <MemoryButton ports={props.memory} language={props.language} />
          <DebugExport logs={props.logs} language={props.language} />
          <KeyForgetButton
            store={props.keyStore}
            provider={props.provider}
            language={props.language}
          />
          <FeedbackLink provider={props.provider} language={props.language} />
          {props.hasRoomMode && <RoomCredit />}
        </div>
      </div>
    </header>
  );
}

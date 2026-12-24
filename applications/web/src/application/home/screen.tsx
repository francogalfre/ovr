import { useEffect, useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { parseApiKey } from "@ovr/contracts/key/schema";
import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { debugLogs } from "@ovr/copilot/debug/client";
import type { DebugLogs } from "@ovr/copilot/debug/schema";
import { KeyField } from "@ovr/ui/key/field";
import {
  selectCatch,
  selectKeyMessages,
  selectPlaceholder,
  selectProviderLinkMessages,
} from "@ovr/ui/key/messages";
import { KeyRemember } from "@ovr/ui/key/remember";
import { useKey } from "@ovr/ui/key/use";
import type { MemoryPorts } from "@ovr/copilot/memory/schema";
import { ProviderControl } from "@ovr/ui/preference/providers";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

import { startFromHome } from "@/application/home/start";
import { browserConnection } from "@/offline/connection";
import { OfflineNotice } from "@/offline/notice";
import { useOnline } from "@/offline/use";
import { OptionsDialog } from "@/application/options/dialog";
import { prefetchEngine } from "@/room/ahead";
import { isRoomDevice } from "@/room/support";
import { prepareBrowserSession } from "@/session/launch";
import type { BrowserSessionLaunch } from "@/session/schema";

const START_CLASS_NAME =
  "mt-3 flex h-12 w-full items-center justify-center rounded-full px-4 text-[15px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

const READY_START_CLASS_NAME = `${START_CLASS_NAME} bg-corona text-umbra hover:bg-corona/90`;

const DISABLED_START_CLASS_NAME = `${START_CLASS_NAME} bg-corona/12 text-corona/60`;

const LOGO_CLASS_NAME =
  "size-[136px] [@media(min-height:740px)_and_(max-width:639px)]:size-[184px] min-[640px]:size-[208px]";

const FOCUS_CLASS_NAME =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

export type HomeScreenProps = {
  store: KeyStore;
  memory: MemoryPorts;
  logs: DebugLogs;
  language: string;
  provider: Provider;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
  onStarted: (launch: BrowserSessionLaunch) => void;
};

export function HomeScreen(props: HomeScreenProps): ReactElement {
  const { store, memory, logs, language, provider, onProviderChange, onLanguageChange, onStarted } =
    props;
  const messages = selectKeyMessages(language);
  const apiKey = useKey(store, provider);
  const isOnline = useOnline(browserConnection);
  const [isChangingKey, setIsChangingKey] = useState(false);
  const [draftKey, setDraftKey] = useState("");
  const [shouldRemember, setShouldRemember] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const isEnteringKey = apiKey === null || isChangingKey;
  const isDisabledLooking = isEnteringKey && draftKey === "";
  const hasKey = apiKey !== null || parseApiKey(provider, draftKey).success;

  useEffect(
    function downloadRoomEngineAhead() {
      if (hasKey && isRoomDevice(window, debugLogs.logger("room"))) {
        prefetchEngine();
      }
    },
    [hasKey],
  );

  function handleDraftKeyChange(nextDraftKey: string): void {
    setDraftKey(nextDraftKey);
    setErrorMessage("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const result = startFromHome({
      store,
      provider,
      apiKey,
      isChangingKey,
      draftKey,
      shouldRemember,
      messages,
      prepare: prepareBrowserSession,
    });

    if (!result.isStarted) {
      setErrorMessage(result.errorMessage);
      return;
    }

    setErrorMessage("");
    onStarted(result.launch);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-umbra pt-[max(1.625rem,env(safe-area-inset-top))] pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1.5rem,env(safe-area-inset-left))] text-corona">
      <div className="flex w-full max-w-[20rem] flex-col items-center">
        <img src="/logo.webp" alt="" width={416} height={416} className={LOGO_CLASS_NAME} />
        <h1 className="mt-3 text-[28px] leading-none font-medium tracking-[-0.02em]">Ovr</h1>
        <p className="mt-2 text-center text-[15px] leading-5 text-balance text-gris">
          {messages.tagline}
        </p>

        <div className="mt-8 w-full">
          <ProviderControl
            provider={provider}
            language={language}
            onProviderChange={onProviderChange}
          />
        </div>

        <form onSubmit={handleSubmit} noValidate className="w-full">
          {isEnteringKey && (
            <KeyField
              label={messages.label}
              placeholder={selectPlaceholder(messages, provider)}
              link={selectProviderLinkMessages(messages, provider)}
              draftKey={draftKey}
              errorMessage={errorMessage}
              onDraftKeyChange={handleDraftKeyChange}
            />
          )}
          {isEnteringKey && draftKey !== "" && (
            <KeyRemember
              label={messages.rememberLabel}
              isChecked={shouldRemember}
              onCheckedChange={setShouldRemember}
            />
          )}
          {!isOnline && (
            <div className="mt-3">
              <OfflineNotice isOnline={isOnline} language={language} provider={provider} />
            </div>
          )}
          <button
            type="submit"
            aria-disabled={isDisabledLooking}
            className={isDisabledLooking ? DISABLED_START_CLASS_NAME : READY_START_CLASS_NAME}
          >
            {messages.startLabel}
          </button>
          {!isEnteringKey && (
            <button
              type="button"
              onClick={() => setIsChangingKey(true)}
              className={`mt-0 flex min-h-11 w-full items-center justify-center text-[13px] text-gris underline underline-offset-4 hover:text-corona ${FOCUS_CLASS_NAME}`}
            >
              {messages.changeKeyLabel}
            </button>
          )}
        </form>

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOptionsOpen}
          onClick={() => setIsOptionsOpen(true)}
          className={`mt-6 flex min-h-11 w-full items-center justify-center text-center text-xs leading-4 text-gris hover:text-corona ${FOCUS_CLASS_NAME}`}
        >
          <span>
            {selectCatch(messages, provider)}{" "}
            <span className="underline">{messages.moreLabel}</span>
          </span>
        </button>

        {isOptionsOpen && (
          <OptionsDialog
            store={store}
            memory={memory}
            logs={logs}
            language={language}
            provider={provider}
            onLanguageChange={onLanguageChange}
            onClose={() => setIsOptionsOpen(false)}
          />
        )}
      </div>
    </main>
  );
}

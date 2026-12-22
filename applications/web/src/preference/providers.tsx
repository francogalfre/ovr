import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { ChoiceGroup } from "@/choice/group";
import type { Choice } from "@/choice/group";
import { selectPreferenceMessages } from "@/preference/messages";

const PROVIDER_CHOICES: readonly Choice<Provider>[] = [
  { value: "gemini", label: "Gemini" },
  { value: "openai", label: "OpenAI" },
];

export type ProviderControlProps = {
  provider: Provider;
  language: string;
  variant?: "compact" | "wide";
  onProviderChange: (provider: Provider) => void;
};

export function ProviderControl({
  provider,
  language,
  variant = "compact",
  onProviderChange,
}: ProviderControlProps): ReactElement {
  return (
    <ChoiceGroup
      legend={selectPreferenceMessages(language).providerLegend}
      name="provider"
      choices={PROVIDER_CHOICES}
      selected={provider}
      variant={variant}
      onSelect={onProviderChange}
    />
  );
}

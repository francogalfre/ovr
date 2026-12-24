import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";
import { ChoiceGroup } from "@ovr/ui/choice/group";
import type { Choice } from "@ovr/ui/choice/group";
import { selectPreferenceMessages } from "@ovr/ui/preference/messages";

const PROVIDER_CHOICES: readonly Choice<Provider>[] = [
  { value: "gemini", label: "Gemini" },
  { value: "openai", label: "GPT" },
];

export type ProviderControlProps = {
  provider: Provider;
  language: string;
  onProviderChange: (provider: Provider) => void;
};

export function ProviderControl({
  provider,
  language,
  onProviderChange,
}: ProviderControlProps): ReactElement {
  return (
    <ChoiceGroup
      legend={selectPreferenceMessages(language).providerLegend}
      name="provider"
      choices={PROVIDER_CHOICES}
      selected={provider}
      onSelect={onProviderChange}
    />
  );
}

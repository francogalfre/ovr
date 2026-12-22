const LEADING_ARTICLES = new Set(["a", "an", "the", "el", "la", "los", "las", "un", "una"]);

const NON_LABEL_CHARACTERS_PATTERN = /[^\p{L}\p{N}\s]/gu;

const WHITESPACE_PATTERN = /\s+/;

export function normalizeLabel(label: string): string {
  const words = label
    .toLowerCase()
    .replace(NON_LABEL_CHARACTERS_PATTERN, " ")
    .split(WHITESPACE_PATTERN)
    .filter((word) => word.length > 0);
  const [firstWord, ...otherWords] = words;

  if (firstWord !== undefined && LEADING_ARTICLES.has(firstWord) && otherWords.length > 0) {
    return otherWords.join(" ");
  }

  return words.join(" ");
}

export function findRequestedLabel(
  modelLabel: string,
  requestedLabels: readonly string[],
): string | null {
  const normalizedModelLabel = normalizeLabel(modelLabel);
  const exactMatch = requestedLabels.find(
    (requestedLabel) => normalizeLabel(requestedLabel) === normalizedModelLabel,
  );

  if (exactMatch !== undefined) {
    return exactMatch.trim();
  }

  const partialMatches = requestedLabels.filter((requestedLabel) =>
    isWordPartialMatch(normalizeLabel(requestedLabel), normalizedModelLabel),
  );
  const [onlyPartialMatch] = partialMatches;

  if (partialMatches.length === 1 && onlyPartialMatch !== undefined) {
    return onlyPartialMatch.trim();
  }

  return null;
}

function isWordPartialMatch(requestedLabel: string, modelLabel: string): boolean {
  if (requestedLabel.length === 0 || modelLabel.length === 0) {
    return false;
  }

  return (
    ` ${requestedLabel} `.includes(` ${modelLabel} `) ||
    ` ${modelLabel} `.includes(` ${requestedLabel} `)
  );
}

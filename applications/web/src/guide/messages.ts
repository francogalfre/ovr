export function describeStepPosition(language: string, step: number, count: number): string {
  return language.trim().toLowerCase().startsWith("en")
    ? `Step ${step} of ${count}`
    : `Paso ${step} de ${count}`;
}

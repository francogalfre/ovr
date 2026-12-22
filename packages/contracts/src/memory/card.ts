const DIGIT_RUN_PATTERN = /\d(?:[ -]*\d)+/g;

const MINIMUM_CARD_DIGIT_COUNT = 13;

const MAXIMUM_CARD_DIGIT_COUNT = 19;

export function containsCardNumber(text: string): boolean {
  return (text.match(DIGIT_RUN_PATTERN) ?? [])
    .map((run) => run.replaceAll(/\D/g, ""))
    .some((digits) => hasCardLength(digits) && passesLuhn(digits));
}

function hasCardLength({ length }: string): boolean {
  return length >= MINIMUM_CARD_DIGIT_COUNT && length <= MAXIMUM_CARD_DIGIT_COUNT;
}

function passesLuhn(digits: string): boolean {
  const sum = [...digits].toReversed().reduce((total, digit, position) => {
    const doubled = Number(digit) * (position % 2 === 0 ? 1 : 2);

    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);

  return sum % 10 === 0;
}

const fractionDigitsByCurrency = new Map<string, number>();

function getFractionDigits(currency: string, locale: string): number {
  // This catalog stores COP in whole pesos, independently of the runtime ICU version.
  if (currency === "COP") return 0;
  const cacheKey = `${currency}:${locale}`;
  const cached = fractionDigitsByCurrency.get(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const digits =
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;

  fractionDigitsByCurrency.set(cacheKey, digits);
  return digits;
}

export function majorAmount(minor: number, currency: string) {
  return minor / 10 ** getFractionDigits(currency, "en-US");
}

export function formatMoney(
  minorUnits: number,
  currency: string,
  locale: string,
): string {
  if (!Number.isSafeInteger(minorUnits)) {
    throw new TypeError("Money must be represented as integer minor units");
  }

  const fractionDigits = getFractionDigits(currency, locale);
  const divisor = 10 ** fractionDigits;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(minorUnits / divisor);
}

export function parseMoney(
  value: string,
  locale: string,
  currency = "USD",
): number {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    throw new TypeError("Money value cannot be empty");
  }

  const parts = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).formatToParts(123_456.78);
  const groupSymbol = parts.find((part) => part.type === "group")?.value ?? ",";
  const decimalSymbol =
    parts.find((part) => part.type === "decimal")?.value ?? ".";
  const normalized = trimmedValue
    .replaceAll(" ", "")
    .replaceAll(groupSymbol, "")
    .replaceAll(decimalSymbol, ".");

  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    throw new TypeError("Money value is not valid for the selected locale");
  }

  const [wholePart, fractionPart = ""] = normalized.split(".");
  const fractionDigits = getFractionDigits(currency, locale);

  if (fractionPart.length > fractionDigits) {
    throw new TypeError("Money value has too many decimal places");
  }

  const paddedFraction = fractionPart.padEnd(fractionDigits, "0");
  const result = Number(`${wholePart}${paddedFraction}`);

  if (!Number.isSafeInteger(result)) {
    throw new RangeError("Money value is outside the safe integer range");
  }

  return result;
}

// Colombia observes UTC-5. Keep the original billing day after shorter months.
export function nextPeriod(start: Date, anchor = start) {
  const offset = 5 * 3600000;
  const local = new Date(start.getTime() - offset);
  const day = new Date(anchor.getTime() - offset).getUTCDate();
  local.setUTCMonth(local.getUTCMonth() + 2, 0);
  local.setUTCDate(Math.min(day, local.getUTCDate()));
  return new Date(local.getTime() + offset);
}

export function canRenew(
  plan: { priceMinor: number; currency: string; intervalMonths: number },
  mandate: {
    consentAt: Date | null;
    sealedToken: string | null;
    authorizedAmount: number;
    currency: string;
  },
) {
  return Boolean(
    mandate.consentAt &&
    mandate.sealedToken &&
    plan.intervalMonths === 1 &&
    plan.priceMinor === mandate.authorizedAmount &&
    plan.currency === mandate.currency,
  );
}

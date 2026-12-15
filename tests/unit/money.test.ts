import { describe, expect, it } from "vitest";

import { formatMoney, parseMoney } from "@/features/catalog/domain/money";

describe("money formatting", () => {
  it("formats Colombian pesos from integer minor units", () => {
    expect(formatMoney(259_900, "COP", "es-CO")).toContain("259.900");
  });

  it("formats US dollars without floating-point arithmetic", () => {
    expect(formatMoney(129_99, "USD", "en-US")).toBe("$129.99");
  });

  it("rejects fractional minor units", () => {
    expect(() => formatMoney(129.5, "USD", "en-US")).toThrow(
      "Money must be represented as integer minor units",
    );
  });

  it("parses user-entered decimal money into minor units", () => {
    expect(parseMoney("1,299.95", "en-US")).toBe(129_995);
  });
});

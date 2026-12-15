import { createHash } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import {
  checkTransaction,
  processTestOrder,
  queryGatewayOrder,
} from "@/infrastructure/payments/gateway-order";
import { verifyGatewayNotification } from "@/infrastructure/payments/placetopay-notification";
import { majorAmount } from "@/features/catalog/domain/money";

const payment = {
  reference: "VIT-TEST",
  description: "Order",
  amount: { currency: "COP", total: 699900 },
};
const status = {
  status: "APPROVED",
  date: new Date().toISOString(),
  reason: "00",
  message: "ok",
};
const trx = { ...payment, status, internalReference: 123 };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("binds settlement to the exact order, currency, total and provider ID", () => {
  expect(majorAmount(699900, "COP")).toBe(699900);
  expect(majorAmount(123, "USD")).toBe(1.23);
  expect(checkTransaction(trx, payment, 123).status.status).toBe("APPROVED");
  for (const change of [
    { reference: "other" },
    { internalReference: 1 },
    { amount: { ...payment.amount, total: 1 } },
    { amount: { ...payment.amount, currency: "USD" } },
  ]) {
    expect(() =>
      checkTransaction({ ...trx, ...change }, payment, 123),
    ).toThrow();
  }
});
it("verifies gateway notifications separately from checkout notifications", () => {
  const signature = createHash("sha256")
    .update("123APPROVEDsecret")
    .digest("hex");
  expect(verifyGatewayNotification({ ...trx, signature }, "secret")).toBe(true);
  expect(
    verifyGatewayNotification(
      { ...trx, signature, internalReference: 111 },
      "secret",
    ),
  ).toBe(false);
});
it("recovers a lost process response by search without charging twice", async () => {
  vi.stubEnv("PLACETOPAY_LOGIN", "sandbox");
  vi.stubEnv("PLACETOPAY_SECRET_KEY", "fake");
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ status: { ...status, status: "OK" } }),
    )
    .mockRejectedValueOnce(new Error("timeout"))
    .mockResolvedValueOnce(Response.json({ transactions: [trx] }));
  vi.stubGlobal("fetch", fetcher);
  expect(
    await processTestOrder(payment, "approved", {
      payer: {},
      ipAddress: "127.0.0.1",
      userAgent: "test",
      locale: "es_CO",
    }),
  ).toBeNull();
  expect((await queryGatewayOrder(payment, null)).internalReference).toBe(123);
  expect(fetcher.mock.calls.map(([u]) => u.split("/").pop())).toEqual([
    "information",
    "process",
    "search",
  ]);
  expect(JSON.parse(fetcher.mock.calls[1][1].body).idempotenceKey).toBe(
    payment.reference,
  );
});
it("never sends sandbox cards to a different host", async () => {
  vi.stubEnv("PLACETOPAY_GATEWAY_BASE_URL", "https://example.com/rest");
  await expect(queryGatewayOrder(payment, null)).rejects.toThrow(
    "Sandbox only",
  );
});

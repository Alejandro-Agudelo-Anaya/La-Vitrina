import { z } from "zod";
import { runGatewayOperation } from "./placetopay-client";
import { statusSchema } from "./placetopay-contract";

const transaction = z.object({
  status: statusSchema,
  internalReference: z.number().int().positive(),
  reference: z.string(),
  amount: z.object({ total: z.number(), currency: z.string() }),
});
type Expected = {
  reference: string;
  amount: { total: number; currency: string };
};

export function checkTransaction(
  value: unknown,
  expected: Expected,
  id?: number,
) {
  const result = transaction.parse(value);
  if (
    (id && result.internalReference !== id) ||
    result.reference !== expected.reference ||
    result.amount.currency !== expected.amount.currency ||
    result.amount.total !== expected.amount.total
  ) {
    throw new Error("Payment mismatch");
  }
  return result;
}

export function requireSandbox() {
  const base =
    process.env.PLACETOPAY_GATEWAY_BASE_URL ??
    "https://api-test.placetopay.com/rest";
  if (base.replace(/\/$/, "") !== "https://api-test.placetopay.com/rest")
    throw new Error("Sandbox only");
}

export async function processTestOrder(
  payment: Expected & { description: string },
  scenario: "approved" | "pending" | "rejected",
  details: {
    locale: string;
    payer: Record<string, string>;
    ipAddress: string;
    userAgent: string;
    notificationURL?: string;
  },
) {
  requireSandbox();
  const numbers = {
    approved: "4110760000000081",
    pending: "4110760000000073",
    rejected: "4110760000000016",
  };
  const body = {
    ...details,
    payment,
    instrument: {
      card: { number: numbers[scenario], expiration: "12/30", cvv: "123" },
    },
  };
  const info = await runGatewayOperation(
    "/gateway/information",
    body,
    z.object({ status: statusSchema, requireOtp: z.boolean().optional() }),
  );
  if (info.status.status !== "OK" || info.requireOtp)
    throw new Error("Instrument unavailable");
  // Once process is sent, a timeout may hide a successful charge. Recover by search only.
  try {
    const result = await runGatewayOperation(
      "/gateway/process",
      { ...body, idempotenceKey: payment.reference },
      z.unknown(),
    );
    return checkTransaction(result, payment);
  } catch {
    return null;
  }
}

export async function queryGatewayOrder(expected: Expected, id: number | null) {
  requireSandbox();
  if (id) {
    const response = await runGatewayOperation(
      "/gateway/query",
      { internalReference: id },
      transaction,
    );
    return checkTransaction(response, expected, id);
  }
  const found = await runGatewayOperation(
    "/gateway/search",
    { ...expected },
    z.object({ transactions: z.array(transaction).length(1) }),
  );
  return checkTransaction(found.transactions[0], expected);
}

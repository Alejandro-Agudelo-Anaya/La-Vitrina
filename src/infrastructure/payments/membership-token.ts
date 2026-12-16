import {
  createHmac,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { z } from "zod";
import { checkTransaction, requireSandbox } from "./gateway-order";
import { runGatewayOperation } from "./placetopay-client";
import { statusSchema } from "./placetopay-contract";

function key(owner: string) {
  const secret = process.env.PLACETOPAY_SECRET_KEY;
  if (!secret) throw new Error("Missing key");
  return createHmac("sha256", secret)
    .update("vitrina-membership-v1:" + owner)
    .digest();
}

export function sealToken(owner: string, token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(owner), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function openToken(owner: string, value: string) {
  const data = Buffer.from(value, "base64url");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key(owner),
    data.subarray(0, 12),
  );
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString();
}

type Charge = {
  reference: string;
  description: string;
  amount: { total: number; currency: string };
};
const demo = {
  locale: "es_CO",
  ipAddress: "127.0.0.1",
  userAgent: "Vitrina+ sandbox",
  payer: {
    name: "Vitrina",
    surname: "Sandbox",
    email: "sandbox@vitrina.invalid",
    documentType: "CC",
    document: "12345678",
    mobile: "3115551212",
  },
};
export async function tokenizeDemo(payment: Charge) {
  requireSandbox();
  const body = {
    ...demo,
    payment,
    instrument: {
      card: { number: "4110760000000081", expiration: "12/30", cvv: "123" },
    },
  };
  const info = await runGatewayOperation(
    "/gateway/information",
    body,
    z.object({ status: statusSchema, requireOtp: z.boolean().optional() }),
  );
  if (info.status.status !== "OK" || info.requireOtp)
    throw new Error("Instrument unavailable");
  const response = await runGatewayOperation(
    "/gateway/tokenize",
    body,
    z.object({
      status: statusSchema,
      instrument: z.object({ token: z.object({ token: z.string().min(1) }) }),
    }),
  );
  if (response.status.status !== "OK") throw new Error("Token unavailable");
  return response.instrument.token.token;
}

export async function chargeToken(
  payment: Charge,
  token: string,
  origin: string,
) {
  requireSandbox();
  const body = {
    ...demo,
    payment,
    instrument: { token: { token } },
    idempotenceKey: payment.reference,
    notificationURL: origin.startsWith("https://")
      ? origin + "/api/webhooks/placetopay"
      : undefined,
  };
  const result = await runGatewayOperation(
    "/gateway/process",
    body,
    z.unknown(),
  );
  return checkTransaction(result, payment);
}

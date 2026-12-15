import { z } from "zod";

import {
  createFreshAuth,
  runGatewayOperation,
} from "@/infrastructure/payments/placetopay-client";

const operationSchema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("gateway_information") }),
  z.object({ operation: z.literal("gateway_interests") }),
  z.object({ operation: z.literal("gateway_balance") }),
  z.object({ operation: z.literal("gateway_process") }),
  z.object({ operation: z.literal("gateway_process_rejected") }),
  z.object({ operation: z.literal("gateway_process_pending") }),
  z.object({ operation: z.literal("gateway_query"), internalReference: z.number().int() }),
  z.object({ operation: z.literal("gateway_search"), reference: z.string().min(1) }),
  z.object({ operation: z.literal("gateway_action"), internalReference: z.number().int(), action: z.enum(["reverse", "refund", "process", "void", "dispersion", "checkout", "reauthorization", "confirm", "cancel"]), authorization: z.string().optional() }),
  z.object({ operation: z.literal("gateway_tokenize") }),
  z.object({ operation: z.literal("gateway_token_query"), token: z.string().min(1) }),
  z.object({ operation: z.literal("gateway_token_invalidate"), token: z.string().min(1) }),
  z.object({ operation: z.literal("checkout_session_partial") }),
  z.object({ operation: z.literal("checkout_session_preauthorization") }),
  z.object({ operation: z.literal("checkout_session_recurrence") }),
  z.object({ operation: z.literal("checkout_session_subscription") }),
  z.object({ operation: z.literal("checkout_session_dispersion") }),
  z.object({ operation: z.literal("checkout_session_confirmation") }),
  z.object({ operation: z.literal("checkout_cancel_session"), requestId: z.number().int() }),
  z.object({ operation: z.literal("checkout_transaction_action"), internalReference: z.number().int(), action: z.enum(["reverse", "reauthorization", "checkout", "confirm", "cancel"]), total: z.number().nonnegative().optional() }),
  z.object({ operation: z.literal("checkout_collect"), token: z.string().min(1) }),
  z.object({ operation: z.literal("checkout_token_invalidate"), token: z.string().min(1) }),
]);

export type PlacetopayOperation = z.infer<typeof operationSchema>;

const approvedCard = {
  number: "4110760000000081",
  expiration: "12/30",
  cvv: "123",
};
const payer = {
  name: "Vitrina",
  surname: "Sandbox",
  email: "sandbox@vitrina.invalid",
  documentType: "CC",
  document: "12345678",
  mobile: "3115551212",
};
const payment = {
  reference: `VIT-LAB-${Date.now()}`,
  description: "Vitrina sandbox operation",
  amount: { currency: "USD", total: 100 },
};
const common = { locale: "es_CO", payer, payment, ipAddress: "127.0.0.1", userAgent: "Vitrina sandbox lab" };

async function checkoutPost(path: string, body: Record<string, unknown>) {
  const base = (process.env.PLACETOPAY_CHECKOUT_BASE_URL ?? "https://checkout-test.placetopay.com").replace(/\/$/, "");
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, auth: createFreshAuth() }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Placetopay checkout operation failed: HTTP ${response.status}`);
  return payload;
}

function redactPayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactPayload);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      /(?:token|secret|number|cvv|tranKey|nonce|authorization)/i.test(key)
        ? key === "authorization" && typeof child === "string"
          ? child
          : "[redacted]"
        : redactPayload(child),
    ]),
  );
}

export async function runPlacetopayOperation(rawInput: unknown) {
  const input = operationSchema.parse(rawInput);
  let result: unknown;

  switch (input.operation) {
    case "gateway_information":
      result = await runGatewayOperation("/gateway/information", { ...common, instrument: { card: approvedCard } }, z.unknown());
      break;
    case "gateway_interests":
      result = await runGatewayOperation("/gateway/interests", { ...common, instrument: { card: approvedCard, credit: { installment: 2, kind: "ISSUER_UNKNOWN" } } }, z.unknown());
      break;
    case "gateway_balance":
      result = await runGatewayOperation("/gateway/balance", { ...common, instrument: { card: approvedCard } }, z.unknown());
      break;
    case "gateway_process":
    case "gateway_process_rejected":
    case "gateway_process_pending":
      result = await runGatewayOperation("/gateway/process", {
        ...common,
        instrument: {
          card: input.operation === "gateway_process_rejected"
            ? { ...approvedCard, number: "4110760000000016" }
            : input.operation === "gateway_process_pending"
              ? { ...approvedCard, number: "4110760000000073" }
              : approvedCard,
        },
        idempotenceKey: `lab-${Date.now()}`.slice(0, 32),
      }, z.unknown());
      break;
    case "gateway_query":
      result = await runGatewayOperation("/gateway/query", { internalReference: input.internalReference, locale: "es_CO" }, z.unknown());
      break;
    case "gateway_search":
      result = await runGatewayOperation("/gateway/search", { ...common, reference: input.reference, amount: payment.amount }, z.unknown());
      break;
    case "gateway_action":
      result = await runGatewayOperation("/gateway/transaction", { locale: "es_CO", action: input.action, internalReference: input.internalReference, authorization: input.authorization }, z.unknown());
      break;
    case "gateway_tokenize":
      result = await runGatewayOperation("/gateway/tokenize", { ...common, instrument: { card: approvedCard } }, z.unknown());
      break;
    case "gateway_token_query":
      result = await runGatewayOperation("/gateway/token", { instrument: { token: { token: input.token } }, locale: "es_CO" }, z.unknown());
      break;
    case "gateway_token_invalidate":
      result = await checkoutGatewayInvalidate(input.token);
      break;
    case "checkout_session_partial":
    case "checkout_session_preauthorization":
    case "checkout_session_recurrence":
    case "checkout_session_subscription":
    case "checkout_session_dispersion":
    case "checkout_session_confirmation": {
      const sessionPayment = {
        ...payment,
        allowPartial: input.operation === "checkout_session_partial",
        recurring: input.operation === "checkout_session_recurrence"
          ? { periodicity: "M", interval: 1, maxPeriods: 3, notificationUrl: "https://vitrina.alejoanaya.dev/api/webhooks/placetopay" }
          : undefined,
        dispersion: input.operation === "checkout_session_dispersion"
          ? [
              { agreementType: "MERCHANT", amount: { currency: "USD", total: 70 } },
              { agreementType: "MERCHANT", amount: { currency: "USD", total: 30 } },
            ]
          : undefined,
      };
      result = await checkoutPost("/api/session", {
        locale: "es_CO",
        payment: input.operation === "checkout_session_subscription" ? undefined : sessionPayment,
        subscription: input.operation === "checkout_session_subscription"
          ? { reference: `SUB-LAB-${Date.now()}`, description: "Vitrina sandbox subscription" }
          : undefined,
        type: input.operation === "checkout_session_preauthorization" ? "checkin" : undefined,
        metadata: input.operation === "checkout_session_confirmation" ? { requiresConfirmation: true } : undefined,
        expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        ipAddress: common.ipAddress,
        userAgent: common.userAgent,
        returnUrl: "https://vitrina.alejoanaya.dev/es/payment-lab",
      });
      break;
    }
    case "checkout_cancel_session":
      result = await checkoutPost(`/api/session/${input.requestId}/cancel`, {});
      break;
    case "checkout_transaction_action":
      result = await checkoutPost("/api/transaction", {
        action: input.action,
        internalReference: input.internalReference,
        amount: input.total === undefined ? undefined : { currency: "USD", total: input.total },
      });
      break;
    case "checkout_collect":
      result = await checkoutPost("/api/collect", { ...common, instrument: { token: { token: input.token } } });
      break;
    case "checkout_token_invalidate":
      result = await checkoutPost("/api/instrument/invalidate", { instrument: { token: { token: input.token } }, locale: "es_CO" });
      break;
  }

  return redactPayload(result);
}

async function checkoutGatewayInvalidate(token: string) {
  const config = process.env.PLACETOPAY_GATEWAY_BASE_URL ?? "https://api-test.placetopay.com/rest";
  const response = await fetch(`${config.replace(/\/$/, "")}/invalidate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ auth: createFreshAuth(), instrument: { token: { token } }, locale: "es_CO" }),
  });
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Placetopay invalidation failed: HTTP ${response.status}`);
  return payload;
}

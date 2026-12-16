import { z } from "zod";

import {
  createPlacetopayAuth,
  webCheckoutCreateResponseSchema,
  webCheckoutQueryResponseSchema,
  webCheckoutSessionSchema,
  type WebCheckoutSession,
} from "@/infrastructure/payments/placetopay-contract";

const configSchema = z.object({
  login: z.string().min(1),
  secretKey: z.string().min(1),
  checkoutBaseUrl: z.url().default("https://checkout-test.placetopay.com"),
  gatewayBaseUrl: z.url().default("https://api-test.placetopay.com/rest"),
});

function getConfig() {
  return configSchema.parse({
    login: process.env.PLACETOPAY_LOGIN,
    secretKey: process.env.PLACETOPAY_SECRET_KEY,
    checkoutBaseUrl: process.env.PLACETOPAY_CHECKOUT_BASE_URL,
    gatewayBaseUrl: process.env.PLACETOPAY_GATEWAY_BASE_URL,
  });
}

function url(base: string, path: string) {
  return `${base.replace(/\/$/, "")}${path}`;
}

async function postJson<T>(
  endpoint: string,
  body: unknown,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await response.json().catch(() => ({}));
  const labStatus =
    schema instanceof z.ZodUnknown &&
    z
      .object({ status: z.object({ message: z.string(), status: z.string() }) })
      .safeParse(payload).success;
  if (!response.ok && !labStatus) {
    throw new Error(`Placetopay request failed with HTTP ${response.status}`);
  }
  return schema.parse(payload);
}

export function createFreshAuth() {
  const config = getConfig();
  return createPlacetopayAuth({
    login: config.login,
    secretKey: config.secretKey,
  });
}

export async function createWebCheckoutSession(
  input: Omit<WebCheckoutSession, "auth">,
) {
  const config = getConfig();
  const request = webCheckoutSessionSchema.parse({
    ...input,
    auth: createFreshAuth(),
  });
  return postJson(
    url(config.checkoutBaseUrl, "/api/session"),
    request,
    webCheckoutCreateResponseSchema,
  );
}

export async function queryWebCheckoutSession(requestId: number) {
  const config = getConfig();
  return postJson(
    url(config.checkoutBaseUrl, `/api/session/${requestId}`),
    { auth: createFreshAuth() },
    webCheckoutQueryResponseSchema,
  );
}

export async function cancelWebCheckoutSession(requestId: number) {
  const config = getConfig();
  return postJson(
    url(config.checkoutBaseUrl, `/api/session/${requestId}/cancel`),
    { auth: createFreshAuth() },
    z.object({
      status: z.object({
        status: z.string(),
        reason: z.string(),
        message: z.string(),
        date: z.string(),
      }),
      session: z.unknown().optional(),
    }),
  );
}

export async function runGatewayOperation<T>(
  path: string,
  body: Record<string, unknown>,
  schema: z.ZodType<T>,
) {
  const config = getConfig();
  return postJson(
    url(config.gatewayBaseUrl, path),
    { ...body, auth: createFreshAuth() },
    schema,
  );
}

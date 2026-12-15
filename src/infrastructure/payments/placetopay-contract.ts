import { createHash, randomBytes } from "node:crypto";

import { z } from "zod";

export const authenticationSchema = z.object({
  login: z.string().min(1),
  tranKey: z.string().min(1),
  nonce: z.string().min(1),
  seed: z.string().datetime({ offset: true }),
});

const amountSchema = z.object({
  currency: z.string().length(3),
  total: z.number().positive(),
});

export const paymentRequestSchema = z.object({
  reference: z.string().min(1).max(64),
  description: z.string().min(1).max(255),
  amount: amountSchema,
  allowPartial: z.boolean().optional(),
  subscribe: z.boolean().optional(),
});

export const webCheckoutSessionSchema = z.object({
  auth: authenticationSchema,
  payment: paymentRequestSchema,
  expiration: z.string().datetime({ offset: true }),
  ipAddress: z.string().min(1).max(46),
  userAgent: z.string().min(1).max(255),
  returnUrl: z.url(),
  cancelUrl: z.url().optional(),
  locale: z.string().regex(/^\w{2}_[A-Z]{2}$/).optional(),
  skipResult: z.boolean().optional(),
  buyer: z
    .object({
      name: z.string().min(1),
      surname: z.string().min(1),
      document: z.string().min(1).optional(),
      documentType: z.string().optional(),
      email: z.email().optional(),
      mobile: z.string().optional(),
    })
    .optional(),
});

export const statusSchema = z.object({
  status: z.string(),
  reason: z.string(),
  message: z.string(),
  date: z.string(),
});

export const webCheckoutCreateResponseSchema = z.object({
  status: statusSchema,
  requestId: z.number(),
  processUrl: z.url(),
});

export const webCheckoutQueryResponseSchema = z.object({
  requestId: z.number(),
  status: statusSchema,
  request: z.unknown().nullable().optional(),
  payment: z.array(z.unknown()).nullable().optional(),
  subscription: z.unknown().nullable().optional(),
});

export function createPlacetopayAuth(options: {
  login: string;
  secretKey: string;
  rawNonce?: string | Buffer;
  seed?: string;
}) {
  const rawNonce = options.rawNonce ?? randomBytes(16);
  const nonceBytes = typeof rawNonce === "string" ? Buffer.from(rawNonce) : rawNonce;
  const seed = options.seed ?? new Date().toISOString();
  const digest = createHash("sha256")
    .update(nonceBytes)
    .update(seed)
    .update(options.secretKey)
    .digest("base64");

  return authenticationSchema.parse({
    login: options.login,
    tranKey: digest,
    nonce: nonceBytes.toString("base64"),
    seed,
  });
}

export type PlacetopayAuthentication = z.infer<typeof authenticationSchema>;
export type WebCheckoutSession = z.infer<typeof webCheckoutSessionSchema>;

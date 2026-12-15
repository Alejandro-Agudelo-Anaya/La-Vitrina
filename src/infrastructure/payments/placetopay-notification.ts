import { createHash, timingSafeEqual } from "node:crypto";

import { z } from "zod";

export const checkoutNotificationSchema = z.object({
  status: z.object({
    status: z.string(),
    reason: z.string(),
    message: z.string(),
    date: z.string(),
  }),
  requestId: z.number().int(),
  reference: z.string(),
  signature: z.string(),
});

export type CheckoutNotification = z.infer<typeof checkoutNotificationSchema>;

export function verifyCheckoutNotification(
  notification: CheckoutNotification,
  secretKey: string,
): boolean {
  const received = notification.signature.startsWith("sha256:")
    ? notification.signature.slice("sha256:".length)
    : notification.signature;
  const algorithm = notification.signature.startsWith("sha256:") ? "sha256" : "sha1";
  const expected = createHash(algorithm)
    .update(
      `${notification.requestId}${notification.status.status}${notification.status.date}${secretKey}`,
    )
    .digest("hex");

  const receivedBuffer = Buffer.from(received, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

export function getNotificationEventKey(notification: CheckoutNotification): string {
  return createHash("sha256")
    .update(
      `${notification.requestId}:${notification.reference}:${notification.status.status}:${notification.status.date}:${notification.signature}`,
    )
    .digest("hex");
}

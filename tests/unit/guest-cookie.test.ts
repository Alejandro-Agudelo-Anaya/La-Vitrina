import { expect, it } from "vitest";
import {
  createGuestCartHandle,
  guestCookieValue,
} from "@/features/cart/services/cart-service";
it("accepts generated guest cookies and keeps member identifiers server-side", () => {
  const value = createGuestCartHandle();
  expect(guestCookieValue(value)).toBe(value);
  expect(guestCookieValue("owner:12345678901234567890123456")).toBeUndefined();
  expect(guestCookieValue("")).toBeUndefined();
});

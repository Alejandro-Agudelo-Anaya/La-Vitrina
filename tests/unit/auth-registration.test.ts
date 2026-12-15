import { describe, expect, it } from "vitest";

import { registrationSchema, usernameSchema } from "@/features/auth/domain/registration";

const valid = {
  firstName: "Ana",
  lastName: "Pérez",
  documentId: "1020304050",
  phone: "3115551212",
  address: {
    lineOne: "Calle 10 # 20-30",
    city: "Bogotá",
    stateRegion: "Bogotá D.C.",
    country: "CO",
  },
  username: "ana.sport",
  password: "Correct-Horse-2026",
  passwordConfirmation: "Correct-Horse-2026",
};

describe("registration domain", () => {
  it("accepts a complete two-step profile", () => {
    expect(registrationSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a mismatch between passwords", () => {
    expect(
      registrationSchema.safeParse({ ...valid, passwordConfirmation: "different" }).success,
    ).toBe(false);
  });

  it("normalizes and validates usernames", () => {
    expect(usernameSchema.parse("  Ana.Sport ")).toBe("ana.sport");
    expect(usernameSchema.safeParse("admin").success).toBe(false);
    expect(usernameSchema.safeParse("bad username").success).toBe(false);
  });
});

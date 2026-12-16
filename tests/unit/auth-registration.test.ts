import { fieldErrors } from "@/features/auth/domain/form-feedback";
import { describe, expect, it } from "vitest";

import {
  registrationSchema,
  usernameSchema,
} from "@/features/auth/domain/registration";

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
      registrationSchema.safeParse({
        ...valid,
        passwordConfirmation: "different",
      }).success,
    ).toBe(false);
  });

  it("normalizes and validates usernames", () => {
    expect(usernameSchema.parse("  Ana.Sport ")).toBe("ana.sport");
    expect(usernameSchema.safeParse("admin").success).toBe(false);
    expect(usernameSchema.safeParse("bad username").success).toBe(false);
  });
});

it("normalizes formatted phones but rejects separators without enough digits", () => {
  const formatted = registrationSchema.parse({
    ...valid,
    phone: "+57 (300) 123-4567",
  });
  expect(formatted.phone).toBe("+573001234567");
  expect(
    registrationSchema.safeParse({ ...valid, phone: "--------" }).success,
  ).toBe(false);
});
it("returns readable, localized messages and avoids duplicate password warnings", () => {
  const result = registrationSchema.safeParse({
    ...valid,
    phone: "abc",
    password: "abc",
    passwordConfirmation: "abc",
  });
  if (result.success) throw new Error("Invalid registration accepted");
  const es = fieldErrors(result.error, "es");
  expect(es.phone).toContain("8 a 15 dígitos");
  expect(es.password).toContain("10 y 128");
  expect(es.passwordConfirmation).toBeUndefined();
  expect(fieldErrors(result.error, "en").password).toContain("characters");
  expect(JSON.stringify(es)).not.toMatch(
    /regex|pattern|too_small|invalid_format|abc/,
  );
});
it("identifies reserved names and mismatched passwords", () => {
  const result = registrationSchema.safeParse({
    ...valid,
    username: "admin",
    passwordConfirmation: "x",
  });
  if (result.success) throw new Error("Invalid registration accepted");
  const errors = fieldErrors(result.error, "es");
  expect(errors.username).toContain("reservado");
  expect(errors.passwordConfirmation).toContain("no coinciden");
});

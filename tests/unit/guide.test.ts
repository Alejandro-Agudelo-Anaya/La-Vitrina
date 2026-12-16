import { expect, it } from "vitest";
import { guide, searchGuide } from "@/features/learning/data/guide";
import { openLab, sealLab } from "@/infrastructure/payments/lab-context";
import { vi } from "vitest";
it("searches cases, text and JSON fields with or without accents", () => {
  expect(new Set(guide.map((m) => m.id)).size).toBe(guide.length);
  expect(
    searchGuide("autenticacion 102").some((m) => m.id === "case-102"),
  ).toBe(true);
  expect(searchGuide("idempotenceKey").some((m) => m.id === "gateway")).toBe(
    true,
  );
  expect(searchGuide("sunshine")).toHaveLength(2);
  expect(searchGuide("no-match-293512")).toHaveLength(0);
});
it("keeps lab tokens private and isolated by user", () => {
  vi.stubEnv("PLACETOPAY_SECRET_KEY", "test-only");
  try {
    const sealed = sealLab(
      { ...openLab(undefined, "user"), token: "private-token" },
      "user",
    );
    expect(sealed).not.toContain("private-token");
    expect(openLab(sealed, "user").token).toBe("private-token");
    expect(openLab(sealed, "other").token).toBeUndefined();
  } finally {
    vi.unstubAllEnvs();
  }
});

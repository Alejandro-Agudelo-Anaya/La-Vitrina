import { describe, expect, it } from "vitest";

import { isAuthorizedJobRequest } from "@/infrastructure/scheduler/job-auth";

describe("scheduler authorization", () => {
  it("accepts the exact shared secret", () => {
    expect(isAuthorizedJobRequest("job-secret", "job-secret")).toBe(true);
  });

  it("rejects missing or incorrect secrets", () => {
    expect(isAuthorizedJobRequest(null, "job-secret")).toBe(false);
    expect(isAuthorizedJobRequest("wrong", "job-secret")).toBe(false);
  });
});

import { createHmac } from "node:crypto";

const INTERNAL_DOMAIN = "vitrina-user.invalid";

export function getInternalEmail(username: string): string {
  const normalized = username.trim().toLowerCase();
  const digest = createHmac("sha256", "vitrina-username-v1")
    .update(normalized)
    .digest("hex")
    .slice(0, 32);
  return `member-${digest}@${INTERNAL_DOMAIN}`;
}

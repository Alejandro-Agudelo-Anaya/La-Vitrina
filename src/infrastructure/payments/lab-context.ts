import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

export type LabContext = {
  gateway: number[];
  checkout: number[];
  sessions: number[];
  references: string[];
  token?: string;
  expires: number;
};

function key(owner: string) {
  const secret = process.env.PLACETOPAY_SECRET_KEY;
  if (!secret) throw new Error("Sandbox unavailable");
  return createHmac("sha256", secret)
    .update("vitrina-lab-v1:" + owner)
    .digest();
}

export function sealLab(context: LabContext, owner: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(owner), iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify(context)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}
export function openLab(value: string | undefined, owner: string): LabContext {
  if (value)
    try {
      const raw = Buffer.from(value, "base64url");
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key(owner),
        raw.subarray(0, 12),
      );
      decipher.setAuthTag(raw.subarray(12, 28));
      const data = JSON.parse(
        Buffer.concat([
          decipher.update(raw.subarray(28)),
          decipher.final(),
        ]).toString(),
      );
      if (data.expires > Date.now()) return data;
    } catch {
      /* A changed account or an invalid cookie starts an empty sandbox. */
    }
  return {
    gateway: [],
    checkout: [],
    sessions: [],
    references: [],
    expires: Date.now() + 3600000,
  };
}

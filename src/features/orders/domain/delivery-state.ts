export const deliveryStatuses = [
  "paid",
  "processing",
  "packed",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "delayed",
  "failed",
] as const;

export type DeliveryStatus = (typeof deliveryStatuses)[number];

function seededProbability(seed: number, dayIndex: number) {
  let value = (seed ^ ((dayIndex + 1) * 0x9e3779b9)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  value ^= value >>> 15;
  return (value >>> 0) / 4_294_967_296;
}

export function advanceDelivery(
  current: DeliveryStatus,
  seed: number,
  dayIndex: number,
): { status: DeliveryStatus; changed: boolean; cause: "normal" | "delay" | "failure" | "recovered" } {
  if (current === "delivered" || current === "failed") {
    return { status: current, changed: false, cause: "normal" };
  }

  const regular: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
    paid: "processing",
    processing: "packed",
    packed: "in_transit",
    delayed: "out_for_delivery",
  };
  if (regular[current]) {
    return {
      status: regular[current]!,
      changed: true,
      cause: current === "delayed" ? "recovered" : "normal",
    };
  }

  const probability = seededProbability(seed, dayIndex);
  if (current === "in_transit") {
    return probability < 0.06
      ? { status: "delayed", changed: true, cause: "delay" }
      : { status: "out_for_delivery", changed: true, cause: "normal" };
  }
  if (current === "out_for_delivery") {
    return probability < 0.025
      ? { status: "failed", changed: true, cause: "failure" }
      : { status: "delivered", changed: true, cause: "normal" };
  }
  return { status: current, changed: false, cause: "normal" };
}

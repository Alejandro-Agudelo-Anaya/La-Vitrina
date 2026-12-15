import { desc, eq } from "drizzle-orm";

import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  deliveries,
  deliveryEvents,
  orders,
  payments,
  walletEntries,
} from "@/infrastructure/database/schema";

export async function listMemberOrders(ownerId: string) {
  const { database } = await getAdminDatabase();
  const rows = await database
    .select({
      id: orders.id,
      reference: orders.reference,
      status: orders.status,
      totalMinor: orders.totalMinor,
      currency: orders.currency,
      createdAt: orders.createdAt,
      paymentStatus: payments.status,
      paymentReason: payments.reason,
      deliveryId: deliveries.id,
      deliveryStatus: deliveries.status,
      etaAt: deliveries.etaAt,
      elapsedDays: deliveries.elapsedDays,
    })
    .from(orders)
    .leftJoin(payments, eq(payments.orderId, orders.id))
    .leftJoin(deliveries, eq(deliveries.orderId, orders.id))
    .where(eq(orders.ownerId, ownerId))
    .orderBy(desc(orders.createdAt));

  const result = [];
  for (const row of rows) {
    const events = row.deliveryId
      ? await database
          .select()
          .from(deliveryEvents)
          .where(eq(deliveryEvents.deliveryId, row.deliveryId))
          .orderBy(desc(deliveryEvents.sequenceNo))
          .limit(10)
      : [];
    result.push({ ...row, events });
  }
  return result;
}

export async function getMemberWallet(ownerId: string) {
  const { database } = await getAdminDatabase();
  const entries = await database
    .select()
    .from(walletEntries)
    .where(eq(walletEntries.ownerId, ownerId))
    .orderBy(desc(walletEntries.createdAt));
  return {
    balanceMinor: entries.reduce((balance, entry) => balance + entry.amountMinor, 0),
    entries,
  };
}

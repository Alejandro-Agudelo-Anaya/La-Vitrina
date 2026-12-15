import { and, desc, eq, sql } from "drizzle-orm";

import {
  advanceDelivery,
  type DeliveryStatus,
} from "@/features/orders/domain/delivery-state";
import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  deliveries,
  deliveryEvents,
  membershipInvoices,
  memberships,
  orders,
  simulationClocks,
  simulationEvents,
  walletEntries,
} from "@/infrastructure/database/schema";

const dayMs = 24 * 60 * 60 * 1000;

const labels: Record<DeliveryStatus, { es: string; en: string }> = {
  paid: { es: "Pago confirmado", en: "Payment confirmed" },
  processing: { es: "Preparando tu pedido", en: "Preparing your order" },
  packed: { es: "Pedido empacado", en: "Order packed" },
  in_transit: { es: "En tránsito", en: "In transit" },
  out_for_delivery: { es: "En reparto", en: "Out for delivery" },
  delivered: { es: "Pedido entregado", en: "Order delivered" },
  delayed: { es: "Entrega con retraso", en: "Delivery delayed" },
  failed: { es: "Entrega fallida", en: "Delivery failed" },
};

async function ensureClock(ownerId: string) {
  const { database } = await getAdminDatabase();
  const seed = [...ownerId].reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16_777_619) >>> 0,
    2_166_136_261,
  );
  await database
    .insert(simulationClocks)
    .values({ ownerId, randomSeed: seed, simulatedAt: new Date(), lastRealTickAt: new Date() })
    .onConflictDoNothing();
  return database
    .select()
    .from(simulationClocks)
    .where(eq(simulationClocks.ownerId, ownerId))
    .limit(1)
    .then(([clock]) => {
      if (!clock) throw new Error("Could not create simulation clock");
      return clock;
    });
}

export async function getSimulationClock(ownerId: string) {
  return ensureClock(ownerId);
}

export async function syncSimulationClock(ownerId: string) {
  const clock = await ensureClock(ownerId);
  const elapsedMinutes = Math.floor(
    (Date.now() - clock.lastRealTickAt.getTime()) / 60_000,
  );
  const days = Math.min(365, elapsedMinutes * clock.speedMultiplier);
  if (days > 0) await advanceSimulationDays(ownerId, days);
  return getSimulationClock(ownerId);
}

export async function setSimulationSpeed(ownerId: string, speed: 1 | 2) {
  const { database } = await getAdminDatabase();
  await ensureClock(ownerId);
  await database
    .update(simulationClocks)
    .set({ speedMultiplier: speed, lastRealTickAt: new Date(), updatedAt: new Date() })
    .where(eq(simulationClocks.ownerId, ownerId));
  return getSimulationClock(ownerId);
}

export async function advanceSimulationDays(ownerId: string, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new RangeError("Simulation jump must be between 1 and 365 days");
  }
  const { database } = await getAdminDatabase();
  const clock = await ensureClock(ownerId);
  const fromTime = clock.simulatedAt;
  const toTime = new Date(fromTime.getTime() + days * dayMs);
  const transitions: Array<{ deliveryId: string; from: string; to: string }> = [];

  await database.transaction(async (transaction) => {
    const activeDeliveries = await transaction
      .select()
      .from(deliveries)
      .where(
        and(
          eq(deliveries.ownerId, ownerId),
          sql`${deliveries.status} not in ('delivered', 'failed')`,
        ),
      )
      .for("update");

    for (const delivery of activeDeliveries) {
      let status = delivery.status as DeliveryStatus;
      let elapsedDays = delivery.elapsedDays;
      for (let step = 0; step < days && status !== "delivered" && status !== "failed"; step += 1) {
        const result = advanceDelivery(status, clock.randomSeed + Number(delivery.id.replace(/\D/g, "").slice(0, 8) || 1), elapsedDays);
        if (!result.changed) break;
        const previous = status;
        status = result.status;
        elapsedDays += 1;
        transitions.push({ deliveryId: delivery.id, from: previous, to: status });

        await transaction.insert(deliveryEvents).values({
          deliveryId: delivery.id,
          ownerId,
          status,
          titleEs: labels[status].es,
          titleEn: labels[status].en,
          detailEs: result.cause === "delay" ? "La ruta tomó más tiempo de lo previsto." : result.cause === "failure" ? "Se acreditó el valor de la compra en saldo a favor." : null,
          detailEn: result.cause === "delay" ? "The route took longer than expected." : result.cause === "failure" ? "The purchase value was credited to the wallet." : null,
          simulated: true,
          sequenceNo: elapsedDays,
          occurredAt: new Date(fromTime.getTime() + (step + 1) * dayMs),
        });

        if (status === "failed") {
          const [order] = await transaction
            .select({ id: orders.id, totalMinor: orders.totalMinor, currency: orders.currency })
            .from(orders)
            .where(eq(orders.id, delivery.orderId))
            .limit(1);
          if (order) {
            const [{ balance }] = await transaction.select({ balance: sql<number>`coalesce(sum(${walletEntries.amountMinor}), 0)::bigint` }).from(walletEntries).where(eq(walletEntries.ownerId, ownerId));
            await transaction.insert(walletEntries).values({
              ownerId,
              orderId: order.id,
              entryType: "simulation_refund",
              amountMinor: order.totalMinor,
              currency: order.currency,
              balanceAfterMinor: Number(balance) + order.totalMinor,
              uniqueKey: `delivery-refund:${delivery.id}`,
              descriptionEs: `Reembolso simulado por entrega fallida ${order.id.slice(0, 8)}`,
              descriptionEn: `Simulated refund for failed delivery ${order.id.slice(0, 8)}`,
            }).onConflictDoNothing();
          }
        }
      }

      await transaction
        .update(deliveries)
        .set({ status, elapsedDays, lastTransitionAt: toTime, updatedAt: toTime })
        .where(eq(deliveries.id, delivery.id));
    }

    const [membership] = await transaction
      .select()
      .from(memberships)
      .where(and(eq(memberships.ownerId, ownerId), eq(memberships.status, "active")))
      .limit(1);
    if (membership?.renewsAt) {
      let nextRenewal = new Date(membership.renewsAt);
      while (nextRenewal.getTime() <= toTime.getTime()) {
        const periodEnd = new Date(nextRenewal);
        periodEnd.setMonth(periodEnd.getMonth() + 1);
        await transaction.insert(membershipInvoices).values({
          membershipId: membership.id,
          ownerId,
          periodStart: nextRenewal,
          periodEnd,
          amountMinor: 49_900,
          currency: "COP",
          status: "paid",
          simulated: true,
        });
        nextRenewal = periodEnd;
      }
      if (nextRenewal.getTime() !== membership.renewsAt.getTime()) {
        await transaction
          .update(memberships)
          .set({ renewsAt: nextRenewal, updatedAt: new Date() })
          .where(eq(memberships.id, membership.id));
      }
    }

    await transaction.insert(simulationEvents).values({
      ownerId,
      entityType: "clock",
      eventType: "time_jump",
      fromTime,
      toTime,
      payload: { days, transitions: transitions.length },
    });
    await transaction
      .update(simulationClocks)
      .set({ simulatedAt: toTime, lastRealTickAt: new Date(), updatedAt: new Date() })
      .where(eq(simulationClocks.ownerId, ownerId));
  });

  return { simulatedAt: toTime, transitions: transitions.length };
}

export async function getRecentSimulationEvents(ownerId: string) {
  const { database } = await getAdminDatabase();
  return database
    .select()
    .from(simulationEvents)
    .where(eq(simulationEvents.ownerId, ownerId))
    .orderBy(desc(simulationEvents.createdAt))
    .limit(20);
}

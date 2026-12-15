import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const requiredTables = [
  "categories",
  "products",
  "product_variants",
  "product_media",
  "profiles",
  "addresses",
  "carts",
  "cart_items",
  "orders",
  "order_items",
  "payments",
  "payment_events",
  "webhook_events",
  "wallet_entries",
  "membership_plans",
  "memberships",
  "membership_invoices",
  "deliveries",
  "delivery_events",
  "simulation_clocks",
  "simulation_events",
];

describe("database migrations", () => {
  it("cover the core commerce domain with RLS and explicit grants", async () => {
    const migrationDirectory = path.join(process.cwd(), "migrations");
    const files = (await readdir(migrationDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    expect(files.length).toBeGreaterThanOrEqual(4);

    const sql = (
      await Promise.all(
        files.map((file) => readFile(path.join(migrationDirectory, file), "utf8")),
      )
    ).join("\n");

    for (const table of requiredTables) {
      expect(sql).toContain(`create table public.${table}`);
      expect(sql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, "i"),
      );
      expect(sql).toMatch(new RegExp(`grant (?:select|insert)[\\s\\S]*?public\\.${table}`, "i"));
    }
  });
});

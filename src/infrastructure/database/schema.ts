import {
  bigint,
  boolean,
  char,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionEs: text("description_es").notNull(),
  descriptionEn: text("description_en").notNull(),
  priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
  memberPriceMinor: bigint("member_price_minor", { mode: "number" }),
  currency: char("currency", { length: 3 }).notNull().default("COP"),
  premiumOnly: boolean("premium_only").notNull().default(false),
  published: boolean("published").notNull().default(false),
  featuredOrder: integer("featured_order"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    sizeLabel: text("size_label").notNull(),
    colorLabel: text("color_label").notNull(),
    stockAvailable: integer("stock_available").notNull().default(0),
    stockReserved: integer("stock_reserved").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [unique().on(table.productId, table.sizeLabel, table.colorLabel)],
);

export const productMedia = pgTable("product_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  sourcePath: text("source_path").notNull(),
  altText: text("alt_text").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const profiles = pgTable("profiles", {
  ownerId: text("owner_id").primaryKey(),
  username: text("username").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  documentId: text("document_id").notNull(),
  phone: text("phone").notNull(),
  locale: text("locale").notNull().default("es"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const addresses = pgTable("addresses", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull(),
  label: text("label").notNull().default("Home"),
  lineOne: text("line_one").notNull(),
  lineTwo: text("line_two"),
  city: text("city").notNull(),
  stateRegion: text("state_region").notNull(),
  postalCode: text("postal_code"),
  country: char("country", { length: 2 }).notNull().default("CO"),
  deliveryNotes: text("delivery_notes"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id"),
  guestHandleHash: text("guest_handle_hash").unique(),
  currency: char("currency", { length: 3 }).notNull().default("COP"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull().default(1),
    unitPriceMinor: bigint("unit_price_minor", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [unique().on(table.cartId, table.variantId)],
);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  reference: text("reference").notNull().unique(),
  ownerId: text("owner_id"),
  guestHandleHash: text("guest_handle_hash"),
  deliveryAddress: jsonb("delivery_address").notNull(),
  status: text("status").notNull().default("created"),
  totalMinor: bigint("total_minor", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  variantSnapshot: jsonb("variant_snapshot").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceMinor: bigint("unit_price_minor", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  flow: text("flow").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  merchantReference: text("merchant_reference").notNull(),
  requestId: bigint("request_id", { mode: "number" }),
  internalReference: bigint("internal_reference", { mode: "number" }),
  status: text("status").notNull(),
  reason: text("reason"),
  providerMessage: text("provider_message"),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  authorizationCode: text("authorization_code"),
  receipt: text("receipt"),
  redactedResponse: jsonb("redacted_response").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const membershipPlans = pgTable("membership_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionEs: text("description_es").notNull(),
  descriptionEn: text("description_en").notNull(),
  priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull().default("COP"),
  intervalMonths: integer("interval_months").notNull().default(1),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const memberships = pgTable("memberships", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().unique(),
  planId: uuid("plan_id")
    .notNull()
    .references(() => membershipPlans.id),
  status: text("status").notNull(),
  providerTokenReference: text("provider_token_reference"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  renewsAt: timestamp("renews_at", { withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const membershipInvoices = pgTable("membership_invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  membershipId: uuid("membership_id")
    .notNull()
    .references(() => memberships.id, { onDelete: "cascade" }),
  paymentId: uuid("payment_id").references(() => payments.id, {
    onDelete: "set null",
  }),
  ownerId: text("owner_id").notNull(),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  status: text("status").notNull(),
  simulated: boolean("simulated").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const walletEntries = pgTable("wallet_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull(),
  orderId: uuid("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  entryType: text("entry_type").notNull(),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  balanceAfterMinor: bigint("balance_after_minor", {
    mode: "number",
  }).notNull(),
  uniqueKey: text("unique_key").notNull().unique(),
  descriptionEs: text("description_es").notNull(),
  descriptionEn: text("description_en").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const deliveries = pgTable("deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: "cascade" }),
  ownerId: text("owner_id"),
  status: text("status").notNull(),
  etaAt: timestamp("eta_at", { withTimezone: true }),
  estimatedDays: integer("estimated_days").notNull().default(4),
  elapsedDays: integer("elapsed_days").notNull().default(0),
  lastTransitionAt: timestamp("last_transition_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const deliveryEvents = pgTable("delivery_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  deliveryId: uuid("delivery_id")
    .notNull()
    .references(() => deliveries.id, { onDelete: "cascade" }),
  ownerId: text("owner_id"),
  status: text("status").notNull(),
  titleEs: text("title_es").notNull(),
  titleEn: text("title_en").notNull(),
  detailEs: text("detail_es"),
  detailEn: text("detail_en"),
  simulated: boolean("simulated").notNull().default(false),
  occurredAt: timestamp("occurred_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  sequenceNo: integer("sequence_no").notNull(),
});

export const simulationClocks = pgTable("simulation_clocks", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull().unique(),
  simulatedAt: timestamp("simulated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  speedMultiplier: integer("speed_multiplier").notNull().default(1),
  running: boolean("running").notNull().default(true),
  randomSeed: bigint("random_seed", { mode: "number" }).notNull(),
  lastRealTickAt: timestamp("last_real_tick_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const simulationEvents = pgTable("simulation_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  eventType: text("event_type").notNull(),
  fromTime: timestamp("from_time", { withTimezone: true }).notNull(),
  toTime: timestamp("to_time", { withTimezone: true }).notNull(),
  payload: jsonb("payload").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventKey: text("event_key").notNull().unique(),
  product: text("product").notNull(),
  ownerId: text("owner_id"),
  paymentId: uuid("payment_id").references(() => payments.id, {
    onDelete: "set null",
  }),
  signatureValid: boolean("signature_valid").notNull(),
  payload: jsonb("payload").notNull(),
  processed: boolean("processed").notNull().default(false),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const paymentEvents = pgTable("payment_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  previousStatus: text("previous_status"),
  nextStatus: text("next_status").notNull(),
  source: text("source").notNull(),
  payload: jsonb("payload").notNull().default({}),
  occurredAt: timestamp("occurred_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const membershipBilling = pgTable("membership_billing", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => memberships.ownerId, { onDelete: "cascade" }),
  sealedToken: text("sealed_token"),
  consentAt: timestamp("consent_at", { withTimezone: true }),
  authorizedAmount: bigint("authorized_amount", { mode: "number" }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  pendingPaymentId: uuid("pending_payment_id")
    .unique()
    .references(() => payments.id),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

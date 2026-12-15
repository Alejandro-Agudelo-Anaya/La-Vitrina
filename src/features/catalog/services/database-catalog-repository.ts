import {
  and,
  asc,
  eq,
  ilike,
  inArray,
  or,
  type SQL,
} from "drizzle-orm";

import type { CatalogQuery } from "@/features/catalog/services/catalog-service";
import {
  productSchema,
  type Locale,
  type Product,
} from "@/features/catalog/domain/product";
import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  categories,
  productMedia,
  products,
  productVariants,
} from "@/infrastructure/database/schema";

interface DatabaseProductRow {
  product: typeof products.$inferSelect;
  categorySlug: string;
}

function mapDatabaseProducts(
  rows: DatabaseProductRow[],
  variantRows: (typeof productVariants.$inferSelect)[],
  mediaRows: (typeof productMedia.$inferSelect)[],
): Product[] {
  return rows.map(({ product, categorySlug }) =>
    productSchema.parse({
      id: product.id,
      slug: product.slug,
      name: { es: product.nameEs, en: product.nameEn },
      description: { es: product.descriptionEs, en: product.descriptionEn },
      category: categorySlug,
      priceMinor: product.priceMinor,
      memberPriceMinor: product.memberPriceMinor ?? undefined,
      currency: product.currency,
      premiumOnly: product.premiumOnly,
      media: mediaRows
        .filter((media) => media.productId === product.id)
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((media) => ({ src: media.sourcePath, alt: media.altText })),
      variants: variantRows
        .filter((variant) => variant.productId === product.id)
        .map((variant) => ({
          id: variant.sku,
          size: variant.sizeLabel,
          color: variant.colorLabel,
          stock: Math.max(0, variant.stockAvailable - variant.stockReserved),
        })),
    }),
  );
}

export function hasAmplifyDatabaseConfiguration() {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL || process.env.AMPLIFY_BACKEND_BRANCH_ARN,
  );
}

export class DatabaseCatalogRepository {
  async listProducts(query: CatalogQuery = {}): Promise<Product[]> {
    const { database } = await getAdminDatabase();
    const locale = query.locale ?? "es";
    const predicates: SQL[] = [eq(products.published, true)];

    if (query.category) predicates.push(eq(categories.slug, query.category));
    if (query.search?.trim()) {
      const pattern = `%${query.search.trim()}%`;
      const localizedName = locale === "en" ? products.nameEn : products.nameEs;
      const localizedDescription =
        locale === "en" ? products.descriptionEn : products.descriptionEs;
      const searchFilter = or(
        ilike(localizedName, pattern),
        ilike(localizedDescription, pattern),
        ilike(categories.slug, pattern),
      );
      if (searchFilter) predicates.push(searchFilter);
    }

    let statement = database
      .select({ product: products, categorySlug: categories.slug })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...predicates))
      .orderBy(asc(products.featuredOrder));

    if (query.limit) statement = statement.limit(query.limit) as typeof statement;

    const rows = (await statement) as DatabaseProductRow[];
    if (rows.length === 0) return [];

    const productIds = rows.map(({ product }) => product.id);
    const [variantRows, mediaRows] = await Promise.all([
      database
        .select()
        .from(productVariants)
        .where(inArray(productVariants.productId, productIds)),
      database
        .select()
        .from(productMedia)
        .where(inArray(productMedia.productId, productIds))
        .orderBy(asc(productMedia.sortOrder)),
    ]);

    return mapDatabaseProducts(rows, variantRows, mediaRows);
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const productsResult = await this.listProducts();
    return productsResult.find((product) => product.slug === slug) ?? null;
  }

  async getFeaturedProduct(locale: Locale = "es"): Promise<Product> {
    const [featured] = await this.listProducts({ locale, limit: 1 });
    if (!featured) throw new Error("No published featured product exists");
    return featured;
  }
}

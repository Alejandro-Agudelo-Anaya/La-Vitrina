import { eq } from "drizzle-orm";

import { catalogSeed } from "@/features/catalog/data/catalog-seed";
import {
  closeAdminDatabase,
  getAdminDatabase,
} from "@/infrastructure/database/client";
import {
  categories,
  productMedia,
  products,
  productVariants,
} from "@/infrastructure/database/schema";

const categoryNames = {
  running: { es: "Running", en: "Running" },
  training: { es: "Entrenamiento", en: "Training" },
  cycling: { es: "Ciclismo", en: "Cycling" },
  football: { es: "Fútbol", en: "Football" },
  outdoor: { es: "Outdoor", en: "Outdoor" },
  recovery: { es: "Recuperación", en: "Recovery" },
} as const;

async function seedCatalog() {
  const { database } = await getAdminDatabase();

  await database.transaction(async (transaction) => {
    const categoryIds = new Map<string, string>();

    for (const [sortOrder, [slug, names]] of Object.entries(categoryNames).entries()) {
      const [category] = await transaction
        .insert(categories)
        .values({
          slug,
          nameEs: names.es,
          nameEn: names.en,
          sortOrder,
          active: true,
        })
        .onConflictDoUpdate({
          target: categories.slug,
          set: { nameEs: names.es, nameEn: names.en, sortOrder, active: true },
        })
        .returning({ id: categories.id });

      if (category) categoryIds.set(slug, category.id);
    }

    for (const [featuredOrder, product] of catalogSeed.entries()) {
      const categoryId = categoryIds.get(product.category);
      if (!categoryId) throw new Error(`Missing seeded category: ${product.category}`);

      const [savedProduct] = await transaction
        .insert(products)
        .values({
          categoryId,
          slug: product.slug,
          nameEs: product.name.es,
          nameEn: product.name.en,
          descriptionEs: product.description.es,
          descriptionEn: product.description.en,
          priceMinor: product.priceMinor,
          memberPriceMinor: product.memberPriceMinor,
          currency: product.currency,
          premiumOnly: product.premiumOnly,
          published: true,
          featuredOrder,
        })
        .onConflictDoUpdate({
          target: products.slug,
          set: {
            categoryId,
            nameEs: product.name.es,
            nameEn: product.name.en,
            descriptionEs: product.description.es,
            descriptionEn: product.description.en,
            priceMinor: product.priceMinor,
            memberPriceMinor: product.memberPriceMinor,
            currency: product.currency,
            premiumOnly: product.premiumOnly,
            published: true,
            featuredOrder,
          },
        })
        .returning({ id: products.id });

      if (!savedProduct) throw new Error(`Could not seed product: ${product.slug}`);

      for (const variant of product.variants) {
        await transaction
          .insert(productVariants)
          .values({
            productId: savedProduct.id,
            sku: variant.id,
            sizeLabel: variant.size,
            colorLabel: variant.color,
            stockAvailable: variant.stock,
            stockReserved: 0,
          })
          .onConflictDoUpdate({
            target: productVariants.sku,
            set: {
              sizeLabel: variant.size,
              colorLabel: variant.color,
              stockAvailable: variant.stock,
            },
          });
      }

      await transaction
        .delete(productMedia)
        .where(eq(productMedia.productId, savedProduct.id));

      for (const [sortOrder, media] of product.media.entries()) {
        await transaction.insert(productMedia).values({
          productId: savedProduct.id,
          sourcePath: media.src,
          altText: media.alt,
          sortOrder,
        });
      }
    }
  });

  const [counts] = await database
    .select({
      products: products.id,
      variants: productVariants.id,
      media: productMedia.id,
    })
    .from(products)
    .leftJoin(productVariants, eq(productVariants.productId, products.id))
    .leftJoin(productMedia, eq(productMedia.productId, products.id));

  console.log(
    JSON.stringify({
      seededProducts: catalogSeed.length,
      sampleJoinedRow: Boolean(counts),
    }),
  );
}

seedCatalog()
  .then(() => closeAdminDatabase())
  .catch(async (error) => {
    await closeAdminDatabase();
    console.error(error);
    process.exitCode = 1;
  });

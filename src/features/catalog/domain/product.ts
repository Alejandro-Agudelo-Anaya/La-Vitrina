import { z } from "zod";

export const localizedTextSchema = z.object({
  es: z.string().trim().min(1),
  en: z.string().trim().min(1),
});

export const productMediaSchema = z.object({
  src: z.string().trim().min(1),
  alt: z.string().trim().min(1),
});

export const productVariantSchema = z.object({
  id: z.string().trim().min(1),
  size: z.string().trim().min(1),
  color: z.string().trim().min(1),
  stock: z.number().int().nonnegative(),
});

export const productSchema = z
  .object({
    id: z.string().trim().min(1),
    slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: localizedTextSchema,
    description: localizedTextSchema,
    category: z.enum(["running", "training", "cycling", "football", "outdoor", "recovery"]),
    priceMinor: z.number().int().positive(),
    memberPriceMinor: z.number().int().positive().optional(),
    currency: z.string().trim().length(3),
    premiumOnly: z.boolean(),
    media: z.array(productMediaSchema).min(1),
    variants: z.array(productVariantSchema).min(1),
  })
  .superRefine((product, context) => {
    const variantIds = product.variants.map((variant) => variant.id);
    if (new Set(variantIds).size !== variantIds.length) {
      context.addIssue({
        code: "custom",
        message: "Variant identifiers must be unique within a product",
        path: ["variants"],
      });
    }

    if (product.memberPriceMinor && product.memberPriceMinor >= product.priceMinor) {
      context.addIssue({
        code: "custom",
        message: "Member price must be lower than the standard price",
        path: ["memberPriceMinor"],
      });
    }
  });

export type Product = z.infer<typeof productSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;
export type Locale = keyof z.infer<typeof localizedTextSchema>;

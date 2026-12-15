import { catalogSeed } from "@/features/catalog/data/catalog-seed";
import type {
  Locale,
  Product,
  ProductVariant,
} from "@/features/catalog/domain/product";
import {
  DatabaseCatalogRepository,
  hasAmplifyDatabaseConfiguration,
} from "@/features/catalog/services/database-catalog-repository";

export type CatalogQuery = {
  category?: Product["category"];
  search?: string;
  locale?: Locale;
  limit?: number;
};

export interface CatalogService {
  listProducts(query?: CatalogQuery): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getFeaturedProduct(locale?: Locale): Promise<Product>;
  getAvailableVariants(product: Product): ProductVariant[];
  getPrice(product: Product, hasMembership: boolean): number;
}

class SeedCatalogRepository {
  async listProducts(query: CatalogQuery = {}): Promise<Product[]> {
    const normalizedSearch = query.search?.trim().toLocaleLowerCase() ?? "";
    const locale = query.locale ?? "es";

    const products = catalogSeed.filter((product) => {
      const matchesCategory = !query.category || product.category === query.category;
      const localizedName = product.name[locale].toLocaleLowerCase();
      const localizedDescription = product.description[locale].toLocaleLowerCase();
      const matchesSearch =
        normalizedSearch.length === 0 ||
        localizedName.includes(normalizedSearch) ||
        localizedDescription.includes(normalizedSearch) ||
        product.category.includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });

    return query.limit === undefined ? products : products.slice(0, query.limit);
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    return catalogSeed.find((product) => product.slug === slug) ?? null;
  }

  async getFeaturedProduct(): Promise<Product> {
    const featured = catalogSeed[0];
    if (!featured) {
      throw new Error("The catalog seed does not contain a featured product");
    }
    return featured;
  }
}

class CatalogApplicationService implements CatalogService {
  private readonly seedRepository = new SeedCatalogRepository();
  private readonly databaseRepository = new DatabaseCatalogRepository();

  private get repository() {
    return hasAmplifyDatabaseConfiguration()
      ? this.databaseRepository
      : this.seedRepository;
  }

  listProducts(query?: CatalogQuery): Promise<Product[]> {
    return this.repository.listProducts(query);
  }

  getProductBySlug(slug: string): Promise<Product | null> {
    return this.repository.getProductBySlug(slug);
  }

  getFeaturedProduct(locale: Locale = "es"): Promise<Product> {
    return this.repository.getFeaturedProduct(locale);
  }

  getAvailableVariants(product: Product): ProductVariant[] {
    return product.variants.filter((variant) => variant.stock > 0);
  }

  getPrice(product: Product, hasMembership: boolean): number {
    return hasMembership && product.memberPriceMinor
      ? product.memberPriceMinor
      : product.priceMinor;
  }
}

export const catalogService: CatalogService = new CatalogApplicationService();

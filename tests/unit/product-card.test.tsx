import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductCard } from "@/features/catalog/components/product-card";
import { catalogSeed } from "@/features/catalog/data/catalog-seed";

describe("ProductCard", () => {
  it("renders an accessible product link in Spanish", () => {
    const product = catalogSeed.find((item) => !item.premiumOnly);
    if (!product) throw new Error("Expected a standard product fixture");

    render(<ProductCard product={product} locale="es" />);

    expect(
      screen.getByRole("heading", { name: product.name.es }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Ver ${product.name.es}` }),
    ).toBeInTheDocument();
    expect(screen.getByText(/COP/)).toBeInTheDocument();
  });

  it("communicates premium access in English", () => {
    const product = catalogSeed.find((item) => item.premiumOnly);
    if (!product) throw new Error("Expected a premium product fixture");

    render(<ProductCard product={product} locale="en" />);

    expect(screen.getByText("Vitrina+")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Unlock ${product.name.en}` }),
    ).toHaveAttribute("href", `/en/shop/${product.slug}`);
  });
});

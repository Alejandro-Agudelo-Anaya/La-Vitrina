import { expect, test } from "@playwright/test";

test("storefront, catalog, and cart are available", async ({ page }) => {
  await page.goto("/es");
  await expect(page.getByRole("heading", { name: "Velocity Trail 01", level: 1 })).toBeVisible();
  await page.goto("/es/shop");
  await expect(page.getByRole("heading", { name: /El equipo de tu próxima versión/i })).toBeVisible();
  await page.goto("/es/cart");
  await expect(page.getByText(/carrito/i).first()).toBeVisible();
});

test("study routes and downloadable diagram are available", async ({ page }) => {
  await page.goto("/es/explanation");
  await expect(page.getByRole("heading", { name: /Entiende el pago/i })).toBeVisible();
  await page.goto("/es/diagram");
  await expect(page.getByRole("link", { name: /Descargar Mermaid/i })).toHaveAttribute(
    "href",
    "/diagrams/vitrina-payment-flows.mmd",
  );
});

test("mobile storefront does not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

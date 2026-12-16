import { expect, test } from "@playwright/test";

test("storefront, catalog, and cart are available", async ({ page }) => {
  await page.goto("/es");
  await expect(
    page.getByRole("heading", { name: "Velocity Trail 01", level: 1 }),
  ).toBeVisible();
  await page.goto("/es/shop");
  await expect(
    page.getByRole("heading", { name: /El equipo de tu próxima versión/i }),
  ).toBeVisible();
  await page.goto("/es/cart");
  await expect(page.getByText(/carrito/i).first()).toBeVisible();
});

test("study routes and downloadable diagram are available", async ({
  page,
}) => {
  await page.goto("/es/explanation");
  await expect(
    page.getByRole("heading", { name: /El viaje de un pago/i }),
  ).toBeVisible();
  await page.goto("/es/diagram");
  await expect(
    page.getByRole("link", { name: /Descargar Mermaid/i }),
  ).toHaveAttribute("href", "/diagrams/vitrina-payment-flows.mmd");
});

test("mobile storefront does not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the Spanish guide works without storefront navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/explination");
  await expect(page.locator("header,footer")).toHaveCount(0);
  await page.getByRole("button", { name: "Pendiente", exact: true }).click();
  await expect(page.getByText(/2 disponibles · 1 reservada/)).toBeVisible();
  await page.getByRole("button", { name: /Índice y búsqueda/ }).click();
  await page.getByRole("searchbox").fill("autenticacion 102");
  await page.locator('nav a[href="#case-102"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("102");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "El viaje",
  );
});

test("the public delivery includes a PDF and a working membership lesson", async ({
  page,
  request,
}) => {
  const response = await request.get("/answer.pdf");
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await page.goto("/es/explination#subscription-recurrence");
  await page
    .getByRole("button", { name: "Canceló antes", exact: true })
    .click();
  await expect(page.getByText(/Ana desactivó el autopago/)).toBeVisible();
  await page.goto("/es/shop?category=plus");
  await expect(
    page.getByRole("link", { name: "Desbloquear Altura Jersey" }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
});

test("registration explains invalid data at the right step without leaking validator details", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 810 });
  await page.goto("/es/account");
  const field = (name: string) => page.locator("#signup-" + name);
  const next = page.getByRole("button", { name: "Continuar", exact: true });
  await expect(next).toBeEnabled();
  for (const [name, value] of Object.entries({
    firstName: "Ana",
    lastName: "Prueba",
    documentId: "12345678",
    phone: "123",
    lineOne: "Calle 10",
    city: "Cali",
    stateRegion: "Valle",
  }))
    await field(name).fill(value);
  await next.click();
  await expect(field("phone")).toBeFocused();
  await expect(page.locator("#help-phone[role=alert]")).toContainText(
    "8 a 15 dígitos",
  );
  await field("phone").fill("+57 300 123 4567");
  await next.click();
  await expect(field("username")).toBeFocused();
  await field("username").fill("ana.test");
  await field("password").fill("abc");
  await field("passwordConfirmation").fill("abc");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(field("password")).toBeFocused();
  await expect(page.locator("#help-password[role=alert]")).toContainText(
    "10 y 128",
  );
  await expect(page.locator("body")).not.toContainText(
    /invalid_format|too_small|regex|ZodError/,
  );
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(field("phone")).toHaveValue("+57 300 123 4567");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
});

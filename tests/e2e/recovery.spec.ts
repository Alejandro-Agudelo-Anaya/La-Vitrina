import { expect, test } from "@playwright/test";

test("login gives specific feedback for empty fields, offline mode and service errors", async ({
  page,
}) => {
  await page.goto("/es/account");
  const submit = page.getByRole("button", { name: "Entrar", exact: true });
  await submit.click();
  const username = page.locator("input[autocomplete=username]").first();
  const password = page.locator("input[autocomplete=current-password]");
  await expect(username).toBeFocused();
  await expect(page.locator("#missing-password")).toContainText("contraseña");
  await username.fill("   ");
  await submit.click();
  await expect(username).toBeFocused();
  await username.fill("prueba");
  await password.fill("temporal");
  const show = page.getByRole("checkbox", {
    name: "Mostrar contraseña",
    exact: true,
  });
  await show.check();
  await expect(password).toHaveAttribute("type", "text");
  await show.uncheck();
  await expect(password).toHaveAttribute("type", "password");
  await page.route("**/api/auth/login", (route) =>
    route.fulfill({ status: 503, body: "Internal Server Error" }),
  );
  await submit.click();
  await expect(page.locator("form p[role=alert]")).toContainText(
    "no está disponible",
  );
  await page.route("**/api/auth/login", (route) => route.abort());
  await submit.click();
  await expect(page.locator("form p[role=alert]")).toContainText("conexión");
  await password.fill("corregida");
  await expect(page.locator("form p[role=alert]")).toHaveCount(0);
  await expect(submit).toBeEnabled();
});
test("the registration API returns only localized corrections for invalid fields", async ({
  request,
}) => {
  for (const locale of ["es", "en"]) {
    const response = await request.post("/api/auth/register", {
      data: {
        locale,
        username: "admin",
        password: "abc",
        passwordConfirmation: "abc",
        phone: "--------",
        address: {},
      },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("invalid");
    expect(body.fields.phone).toContain(locale === "es" ? "dígitos" : "digits");
    expect(body.fields.password).toContain("10");
    expect(body.fields.passwordConfirmation).toBeUndefined();
    expect(body.fields.username).toContain(
      locale === "es" ? "reservado" : "reserved",
    );
    expect(JSON.stringify(body)).not.toMatch(
      /ZodError|regex|pattern|too_small|invalid_format|abc/,
    );
  }
});
test("size selection recovers after a stock conflict and a network failure", async ({
  page,
}) => {
  await page.goto("/es/shop/velocity-trail-01");
  const add = page.getByRole("button", {
    name: "Agregar al carrito",
    exact: true,
  });
  await expect(add).toBeEnabled();
  const choices = page.locator("main fieldset button:enabled");
  await expect(choices.first()).toHaveAttribute("aria-pressed", "true");
  await page.route("**/api/cart", (route) =>
    route.fulfill({ status: 400, json: { error: "stock" } }),
  );
  await add.click();
  const message = page.locator("main [role=alert]");
  await expect(message).toContainText("unidades");
  await choices.nth(1).click();
  await expect(message).toHaveCount(0);
  await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.route("**/api/cart", (route) => route.abort());
  await add.click();
  await expect(message).toContainText("conexión");
  await expect(add).toBeEnabled();
});
test("guest sees access requirements for exclusive products and a redirect to sign in for private pages", async ({
  page,
}) => {
  await page.goto("/es/shop/altura-jersey");
  await expect(page.locator("main")).toContainText("membresía activa");
  await expect(
    page.getByRole("button", { name: "Agregar al carrito" }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Conocer membresía", exact: true })
    .click();
  await expect(page).toHaveURL(/\/es\/membership/);
  for (const path of ["orders", "membership"]) {
    await page.goto("/es/account/" + path);
    await expect(page).toHaveURL(/\/es\/account$/);
    await expect(
      page.getByRole("button", { name: "Entrar", exact: true }),
    ).toBeEnabled();
  }
});
test("search with no results offers a way back and repeated search terms are handled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 765 });
  await page.goto("/es/shop?category=running");
  await page.locator("#catalog-search").fill("producto inexistente");
  await page.locator("#catalog-search").press("Enter");
  await expect(
    page.getByRole("heading", { name: "Sin resultados" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Ver todos los productos", exact: true })
    .click();
  await expect(page).toHaveURL(/\/es\/shop$/);
  await page.goto("/es/shop?search=Apex&search=xxx");
  await expect(page.locator("main")).toContainText("Apex Training Shell");
  await page.goto("/es/privacy");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
});

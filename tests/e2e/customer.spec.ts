import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const profile = {
  firstName: "María",
  lastName: "Pruebas",
  documentId: "12345678",
  phone: "+57 (300) 123-4567",
  lineOne: "Calle 12 # 22-34",
  city: "Medellín",
  stateRegion: "Antioquia",
};
async function fill(
  page: Page,
  prefix: string,
  values: Record<string, string>,
) {
  for (const [key, value] of Object.entries(values))
    await page.locator("#" + prefix + "-" + key).fill(value);
}
function action(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await expect(page.locator("main")).not.toContainText(
    /invalid_format|too_small|regex|ZodError|Internal Server Error|Application error/,
  );
}
async function addProduct(page: Page) {
  await page.goto("/es/shop/apex-training-shell");
  await action(page, "Agregar al carrito").click();
  await page.getByText("Ver carrito y pagar").waitFor();
}

test("English registration handles empty fields, reserved usernames, mismatch, duplicate and connection loss", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 710 });
  await page.goto("/en/account");
  const next = action(page, "Continue");
  await next.click();
  await expect(page.locator("[id^=signup-][aria-invalid=true]")).toHaveCount(7);
  await expect(page.locator("#signup-firstName")).toBeFocused();
  await fits(page);
  await fill(page, "signup", {
    ...profile,
    documentId: "1.2",
    postalCode: "X".repeat(21),
  });
  await next.click();
  await expect(page.locator("#help-documentId")).toContainText("6–12");
  await expect(page.locator("#help-postalCode")).toContainText("20");
  await fill(page, "signup", {
    documentId: profile.documentId,
    postalCode: "",
  });
  await next.click();
  const submit = action(page, "Create account");
  const password = randomUUID();
  await fill(page, "signup", {
    username: "Admin",
    password,
    passwordConfirmation: password + "!",
  });
  await submit.click();
  await expect(page.locator("#help-username")).toContainText("reserved");
  await expect(page.locator("#help-passwordConfirmation")).toContainText(
    "do not match",
  );
  await fits(page);
  await page.route("**/api/auth/register", (route) =>
    route.fulfill({ status: 409, json: { error: "ZodError" } }),
  );
  await fill(page, "signup", {
    username: "another.user",
    passwordConfirmation: password,
  });
  await submit.click();
  await expect(page.locator("#help-username")).toContainText("taken");
  await expect(page.locator("#signup-username")).toBeFocused();
  await page.route("**/api/auth/register", (route) => route.abort());
  await fill(page, "signup", { username: "different" });
  await submit.click();
  await expect(page.locator("form p[role=alert]")).toContainText("connection");
  await expect(page.locator("#signup-password")).toHaveValue(password);
  await expect(submit).toBeEnabled();
  await fits(page);
});

test("sandbox customer creates account with cart, signs out, signs back in and pays after a rejection", async ({
  page,
  baseURL,
}) => {
  test.skip(
    !process.env.VITRINA_SANDBOX_QA ||
      !baseURL?.includes("--la-vitrina.amplify.app"),
    "Preview only. Creates a test user and orders.",
  );
  test.setTimeout(180000);
  const username = "qa" + randomUUID().slice(0, 8),
    password = randomUUID() + "Aa!";
  await addProduct(page);
  await page.goto("/es/account");
  await expect(action(page, "Continuar")).toBeEnabled();
  await fill(page, "signup", profile);
  await action(page, "Continuar").click();
  await fill(page, "signup", {
    username,
    password,
    passwordConfirmation: password,
  });
  await expect(page.locator("#signup-username")).toHaveValue(username);
  await expect(page.locator("#signup-password")).toHaveAttribute(
    "type",
    "password",
  );
  await action(page, "Crear cuenta").click();
  const signOut = action(page, "Cerrar sesión");
  await signOut.waitFor();
  const cart = async () =>
    (await (await page.request.get("/api/cart")).json()).cart.items;
  expect(await cart()).toHaveLength(1);
  await signOut.click();
  const login = action(page, "Entrar");
  await login.waitFor();
  expect(await cart()).toHaveLength(0);
  await expect(login).toBeEnabled();
  await page
    .locator("[autocomplete=username]")
    .first()
    .fill(username.toUpperCase());
  const secret = page.locator("[autocomplete=current-password]");
  await secret.fill("incorrect");
  await login.click();
  await expect(page.locator("form p[role=alert]")).toContainText(
    "Revisa el usuario",
  );
  await secret.fill(password);
  await login.click();
  await signOut.waitFor();
  expect(await cart()).toHaveLength(1);
  for (const scenario of ["rejected", "approved"]) {
    await page.goto("/es/checkout");
    await expect(page.locator("#contact-phone")).toHaveValue("+573001234567");
    await page.locator("[value=gateway]").check();
    await page.locator("[name=scenario]").selectOption(scenario);
    await fill(page, "contact", { email: "sandbox@example.com" });
    await action(page, "Probar pago directo").click();
    await page.waitForURL(/checkout\/result/);
    await expect(page.locator("h1")).toHaveText(
      scenario === "approved" ? "Pago confirmado." : "Pago no aprobado.",
      { timeout: 30000 },
    );
    expect(await cart()).toHaveLength(scenario === "approved" ? 0 : 1);
    await fits(page);
  }
  await page.goto("/es/account/orders");
  await fits(page);
});

test("sign in still works when guest and member carts exceed stock", async ({
  page,
  baseURL,
}) => {
  test.skip(
    !process.env.VITRINA_SANDBOX_QA ||
      !baseURL?.includes("--la-vitrina.amplify.app"),
    "Preview only. Creates a test account.",
  );
  const username = "qa" + randomUUID().slice(0, 8),
    password = randomUUID() + "Aa!";
  const data = {
    ...profile,
    address: profile,
    username,
    password,
    passwordConfirmation: password,
  };
  const signup = await page.request.post("/api/auth/register", {
    data,
    headers: { origin: baseURL! },
  });
  expect(signup.status()).toBe(200);
  const add = async (quantity: number) =>
    page.request.post("/api/cart", {
      data: { variantSku: "vt01-41-citron", quantity },
    });
  const first = (await (await add(1)).json()).cart.items[0];
  const stock = Math.min(first.stock, 20);
  await page.request.post("/api/auth/logout", { form: { locale: "es" } });
  expect((await add(stock)).ok()).toBe(true);
  await page.goto("/es/account");
  await expect(action(page, "Entrar")).toBeEnabled();
  await page.locator("[autocomplete=username]").first().fill(username);
  await page.locator("[autocomplete=current-password]").fill(password);
  const reply = page.waitForResponse("**/api/auth/login");
  await action(page, "Entrar").click();
  expect((await reply).status()).toBe(200);
  await expect(
    page.getByRole("status").filter({ hasText: "disponibilidad" }),
  ).toBeVisible({ timeout: 10000 });
  const items = (await (await page.request.get("/api/cart")).json()).cart.items;
  expect(items).toHaveLength(1);
  expect(items[0].quantity).toBe(stock);
});

test("guest cart and checkout recover from errors without duplicating a payment", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 725 });
  await page.emulateMedia({ colorScheme: "dark" });
  await addProduct(page);
  await page.getByText("Ver carrito y pagar").click();
  const plus = action(page, "Aumentar cantidad");
  await plus.waitFor();
  await fits(page);
  const item = (await (await page.request.get("/api/cart")).json()).cart
    .items[0];
  if (item.stock > 1) {
    const changed = page.waitForResponse(
      (r) => r.request().method() === "PATCH",
    );
    await plus.click();
    expect((await changed).ok()).toBe(true);
    await expect(
      page.locator("article").getByText("2", { exact: true }),
    ).toBeVisible();
  }
  await page.getByText("Continuar al pago", { exact: true }).click();
  const pay = action(page, "Ir a Placetopay");
  await pay.click();
  await expect(page.locator("#contact-firstName")).toBeFocused();
  await expect(page.locator("[id^=contact-][aria-invalid=true]")).toHaveCount(
    7,
  );
  await fits(page);
  await fill(page, "contact", { ...profile, email: "wrong" });
  await pay.click();
  await expect(page.locator("#contact-email")).toBeFocused();
  await fill(page, "contact", { email: "" });
  await page.locator("[value=gateway]").check();
  await action(page, "Probar pago directo").click();
  await expect(page.locator("#issue-email")).toContainText("correo válido");
  await page.locator("[value=partial]").check();
  await expect(page.locator("#issue-email")).toHaveCount(0);
  const number = page.getByLabel("Número de la tarjeta de prueba");
  for (const [i, last] of ["0081", "0016", "0073"].entries()) {
    await page.getByLabel("Resultado de prueba").selectOption(String(i));
    await expect(number).toHaveValue(new RegExp(last + "$"));
  }
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await action(page, "Copiar").click();
  await expect(page.getByText(/manualmente/)).toBeVisible();
  await expect(number).toBeFocused();
  await page.locator("[value=webcheckout]").check();
  await fits(page);
  const ids: string[] = [];
  await page.route("**/api/checkout/start", (route) => {
    ids.push(route.request().postDataJSON().idempotencyKey);
    return ids.length === 1
      ? route.abort()
      : route.fulfill({ status: 400, json: { error: "cart" } });
  });
  await pay.click();
  await expect(page.getByText(/Se perdió la conexión/)).toBeVisible();
  await pay.click();
  await expect(page.getByText(/Cambió el precio/)).toBeVisible();
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBeTruthy();
  expect(ids[0]).toEqual(ids[1]);
  await expect(page.locator("#contact-phone")).toHaveValue(profile.phone);
  await page.goto("/es/cart");
  await page.getByRole("button", { name: /Eliminar Apex/ }).click();
  await expect(page.getByText("Ir a la tienda", { exact: true })).toBeVisible();
  await page.goto("/es/checkout");
  await expect(page).toHaveURL(/\/es\/cart/);
});

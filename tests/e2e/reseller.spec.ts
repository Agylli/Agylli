import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("catálogo conectado exige sessão e a prévia local não é publicada", async ({ request }) => {
  const response = await request.get("/revendedor/produtos/catalogo");
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ status: "unauthorized" });
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  expect((await request.get("/qa-nuvemshop")).status()).toBe(404);
});
const routes = [
  "/revendedor",
  "/revendedor/entrar",
  "/revendedor/cadastro",
  "/revendedor/recuperar-senha",
  "/revendedor/redefinir-senha",
  "/revendedor/reenviar-confirmacao",
  "/revendedor/solicitar",
  "/revendedor/produtos",
  "/equipe",
  "/equipe/produtos",
];
for (const route of routes) {
  test(`${route}: portal responsivo, acessivel e seguro sem credenciais`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    if (route === "/revendedor/entrar" || route === "/revendedor/cadastro") {
      await expect(page.getByLabel("E-mail", { exact: true })).toBeDisabled();
      await expect(page.getByRole("status")).toContainText("em preparação");
    }
    if (route === "/revendedor/cadastro") {
      await expect(page.locator("#reseller-password")).toHaveAttribute("minlength", "6");
    }
    if (route === "/revendedor/redefinir-senha") {
      await expect(page.locator("#reseller-password")).toHaveAttribute("minlength", "6");
      await expect(page.locator("#password-confirmation")).toHaveAttribute("minlength", "6");
    }
    expect(errors).toEqual([]);
    await page.screenshot({
      path: `test-results/screenshots/portal-${route.replaceAll("/", "-")}-${testInfo.project.name}.png`,
      fullPage: true,
      animations: "disabled",
    });
  });
}
test("entrada do revendedor preserva contato e permite conhecer cadastro e recuperacao", async ({
  page,
}) => {
  await page.goto("/atacado");
  await page
    .getByRole("link", { name: "Já sou revendedor: acessar minha área" })
    .click();
  await expect(page).toHaveURL(/\/revendedor\/entrar$/);
  await page.getByRole("link", { name: "Ainda não tenho cadastro" }).click();
  await expect(page).toHaveURL(/\/revendedor\/cadastro$/);
  await expect(page.getByLabel("Nome completo")).toBeVisible();
  await page.getByRole("link", { name: /Já tenho cadastro/ }).click();
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await expect(page).toHaveURL(/\/revendedor\/recuperar-senha$/);
});
test("home e rodape oferecem cadastro e menu permite escolher a area", async ({ page }) => {
  await page.goto("/");
  const [signup] = await Promise.all([
    page.waitForResponse(response => response.request().isNavigationRequest() && new URL(response.url()).pathname === "/revendedor/cadastro"),
    page.getByRole("link", { name: "Quero ser revendedor", exact: true }).click(),
  ]);
  expect(signup.ok()).toBe(true);
  await expect(page).toHaveURL(/\/revendedor\/cadastro$/);
  await page.getByRole("navigation", { name: "Canais de compra" }).getByRole("link", { name: "Cadastro de revendedor", exact: true }).click();
  await expect(page).toHaveURL(/\/revendedor\/cadastro$/);
  const menu = page.getByRole("button", { name: "Abrir menu" });
  const mobile = await menu.isVisible();
  if (mobile) await menu.click();
  const navigation = page.getByRole("navigation", { name: mobile ? "Navegação móvel" : "Navegação principal", exact: true });
  await navigation.getByRole("link", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByRole("heading", { name: "Escolha sua área" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Área do Revendedor/Parceiro", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.getByRole("link", { name: "Área Adm", exact: true }).click();
  await expect(page).toHaveURL(/\/revendedor\/entrar\?next=%2Fequipe$/);
  await expect(page.getByRole("button", { name: "Entrar no painel da equipe" })).toBeVisible();
  await page.goBack();
  const [login] = await Promise.all([
    page.waitForResponse(response => response.request().isNavigationRequest() && new URL(response.url()).pathname === "/revendedor/entrar"),
    page.getByRole("link", { name: "Área do Revendedor/Parceiro", exact: true }).click(),
  ]);
  expect(login.ok()).toBe(true);
  await expect(page).toHaveURL(/\/revendedor\/entrar$/);
  await page.getByRole("link", { name: "Ainda não tenho cadastro" }).click();
  await expect(page).toHaveURL(/\/revendedor\/cadastro$/);
});
test("acesso da equipe identifica o painel e nao oferece cadastro publico de funcionario",async({page})=>{
  await page.goto("/revendedor/entrar?next=%2Fequipe");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Seu espaço de trabalho.");
  await expect(page.getByRole("button",{name:"Entrar no painel da equipe",exact:true})).toBeDisabled();
  await expect(page.getByRole("main").getByRole("link",{name:"Ainda não tenho cadastro"})).toHaveCount(0);
  await expect(page.getByRole("link",{name:"Entrar na área do revendedor",exact:true})).toHaveAttribute("href","/revendedor/entrar");
});
test("retorno de autenticacao invalido nao redireciona para dominio externo", async ({
  request,
}) => {
  const result = await request.get(
    "/auth/callback?code=FICTICIO&next=https://example.invalid",
    { maxRedirects: 0 },
  );
  expect(result.status()).toBe(307);
  expect(result.headers().location).toContain(
    "/revendedor/entrar?notice=confirmation-error",
  );
  expect(result.headers().location).not.toContain("example.invalid");
  const material = await request.get(
    "/revendedor/materiais/11111111-1111-4111-8111-111111111111",
    { maxRedirects: 0 },
  );
  expect(material.status()).toBe(307);
  expect(material.headers().location).toContain("/revendedor/entrar");
});

test("aviso de link usado orienta login e permite reenviar sem repetir cadastro", async ({ page }) => {
  await page.goto("/revendedor/entrar?notice=confirmation-error");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Se já confirmou seu e-mail, entre com sua senha");
  await page.getByRole("link", { name: "Reenviar e-mail de confirmação" }).click();
  await expect(page).toHaveURL(/\/revendedor\/reenviar-confirmacao$/);
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeDisabled();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reenviar confirmação", exact: true })).toBeDisabled();
});

test("SQL de preparacao nao e servido pela aplicacao", async ({ request }) => {
  const result = await request.get(
    "/supabase/migrations/202611110001_reseller_portal.sql",
  );
  expect(result.status()).toBe(404);
  expect(await result.text()).not.toContain(
    "create table public.reseller_profiles",
  );
  for (const path of ["/supabase/migrations/202611120001_reseller_catalog.sql", "/supabase/migrations/202611120002_material_upload_limit.sql", "/supabase/migrations/202611120003_material_upload_100mb.sql", "/catalogo-preview-local", "/upload-preview-local"]) {
    const response=await request.get(path);
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain("Prévia local com dados fictícios");
  }
});

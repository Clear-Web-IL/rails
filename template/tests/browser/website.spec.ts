import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";
import { signIn } from "./helpers";

test("serves the public website and keeps private pages out of the index", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /About|אודות/ }).click();
  await expect(page).toHaveURL(/\/about$/);
  await page.getByRole("navigation", { name: /Menu|תפריט/ }).getByRole("link", { name: /Contact|צור קשר/ }).click();
  await expect(page).toHaveURL(/\/contact$/);

  const robots = await page.request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  const robotsBody = await robots.text();
  const signIn = await page.request.get("/sign-in");
  if (signIn.status() !== 404) {
    expect(robotsBody).toContain("Disallow: /sign-in");
  }

  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const sitemapBody = await sitemap.text();
  expect(sitemapBody).toContain("/about");
  expect(sitemapBody).toContain("/privacy-policy");
  expect(sitemapBody).toContain("/accessibility-statement");
  expect(sitemapBody).toContain("/terms-of-use");
  expect(sitemapBody).not.toContain("/admin");
});

test("opens the legal pages from the footer", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer.site-footer");
  await footer.getByRole("link", { name: /Privacy policy|מדיניות פרטיות/ }).click();
  await expect(page).toHaveURL(/\/privacy-policy$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /Privacy policy|מדיניות פרטיות/,
  );
  await footer
    .getByRole("link", { name: /Accessibility statement|הצהרת נגישות/ })
    .click();
  await expect(page).toHaveURL(/\/accessibility-statement$/);
  await footer.getByRole("link", { name: /Terms of use|תנאי שימוש/ }).click();
  await expect(page).toHaveURL(/\/terms-of-use$/);
});

test("switches language to Hebrew and uses an RTL layout", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("language-switch").selectOption("he");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("link", { name: "אודות" })).toBeVisible();
});

async function textEdges(locator: Locator) {
  return locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const box = range.getBoundingClientRect();
    return { left: box.left, right: box.right };
  });
}

test("aligns Hebrew phone and email with the RTL start edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByTestId("language-switch").selectOption("he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const footerContact = page
    .locator("footer.site-footer .site-footer-column")
    .nth(1);
  const headingEdges = await textEdges(
    footerContact.getByRole("heading", { name: "צור קשר" }),
  );
  const phoneEdges = await textEdges(footerContact.getByText("03-555-0100"));
  const emailEdges = await textEdges(
    footerContact.getByText("hello@barbershop.example"),
  );
  expect(Math.abs(phoneEdges.right - headingEdges.right)).toBeLessThan(2);
  expect(Math.abs(emailEdges.right - headingEdges.right)).toBeLessThan(2);

  await page.goto("/contact");
  const contactLabelEdges = await textEdges(page.locator("dl dt").first());
  const contactPhoneEdges = await textEdges(page.locator("dl dd").first());
  expect(
    Math.abs(contactPhoneEdges.right - contactLabelEdges.right),
  ).toBeLessThan(2);
});

test("shows catalog service names in the selected language", async ({ page }) => {
  await page.goto("/services");
  const cut = page.getByTestId("service-cut");
  if ((await cut.count()) === 0) return;
  await expect(cut).toContainText("Cut");
  await page.getByTestId("language-switch").selectOption("he");
  await expect(cut).toContainText("תספורת");
  await page.getByTestId("language-switch").selectOption("en");
  await expect(cut).toContainText("Cut");
});

test("shows worker names in the selected language", async ({ page }) => {
  await page.goto("/sign-in");
  if ((await page.getByTestId("sign-in-email").count()) === 0) return;
  await signIn(page, "dana");
  const workerSelect = page.getByTestId("worker-select");
  if ((await workerSelect.count()) === 0) return;
  await expect(workerSelect).toContainText("Noa");
  await page.getByTestId("language-switch").selectOption("he");
  await expect(workerSelect).toContainText("נועה");
  await page.getByTestId("language-switch").selectOption("en");
  await expect(workerSelect).toContainText("Noa");
});

test("supports keyboard navigation and has no serious accessibility violations", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /Skip to content|דלגו לתוכן/ })).toBeFocused();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((item) => item.impact === "serious" || item.impact === "critical")).toEqual([]);
});

test("keeps the footer at the bottom of short pages and below tall content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about");
  const footer = page.locator("footer.site-footer");
  await expect(footer).toBeVisible();
  const shortBox = await footer.boundingBox();
  expect(shortBox).not.toBeNull();
  expect(shortBox!.y + shortBox!.height).toBeGreaterThanOrEqual(798);

  await page.setViewportSize({ width: 1280, height: 360 });
  await page.goto("/contact");
  await expect(page.getByTestId("contact-name")).toBeVisible();
  const tallBox = await footer.boundingBox();
  expect(tallBox).not.toBeNull();
  expect(tallBox!.y).toBeGreaterThan(360);
});

test("sends a contact form message through the configured delivery adapter", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByTestId("contact-name")).toBeVisible();
  await page.getByTestId("contact-submit").click();
  await expect(page.getByTestId("contact-error")).toBeVisible();
  await page.getByTestId("contact-name").fill("Dana");
  await page.getByTestId("contact-email").fill("dana@example.com");
  await page.getByTestId("contact-message").fill("Please call after 16:00.");
  await page.getByTestId("contact-submit").click();
  await expect(page.getByTestId("contact-sent")).toBeVisible();
});

test("lets an anonymous visitor open guest booking", async ({ page }) => {
  const response = await page.goto("/book");
  if (response?.status() === 404) return;
  await expect(page.getByTestId("service-select")).toBeVisible();
  await expect(page.getByTestId("guest-verify-modal")).toBeVisible();
  await expect(page.getByTestId("otp-identifier")).toBeVisible();
});

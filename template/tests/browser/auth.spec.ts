import { expect, test } from "@playwright/test";

test("registers a customer, signs out and recovers without leaking account existence", async ({
  page,
}) => {
  const email = "browser-" + Date.now() + "@example.test";
  await page.goto("/register");
  await page.getByTestId("register-name").fill("Browser Customer");
  await page.getByTestId("otp-identifier").fill(email);
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await page.getByTestId("register-password").fill("long-enough");
  await page.getByTestId("register-submit").click();
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();

  await page.getByRole("button", { name: /Sign out|יציאה/ }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
  await page.getByTestId("sign-in-email").fill(email);
  await page.getByTestId("sign-in-password").fill("long-enough");
  await page.getByTestId("sign-in-password-submit").click();
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();

  await page.getByRole("button", { name: /Sign out|יציאה/ }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/recover");
  await page.getByTestId("recover-email").fill("missing@example.test");
  await page.getByTestId("recover-submit").click();
  await expect(page.getByTestId("recover-message")).toBeVisible();
  const unknown = await page.getByTestId("recover-message").textContent();
  await page.getByTestId("recover-email").fill(email);
  await page.getByTestId("recover-submit").click();
  await expect(page.getByTestId("recover-message")).toHaveText(unknown ?? "");
});

import { expect, test } from "@playwright/test";

test("denies the customer profile page to a verified guest", async ({
  page,
}) => {
  const email = "guest-profile-" + Date.now() + "@example.test";
  await page.goto("/book");
  await expect(page.getByTestId("guest-verify-modal")).toBeVisible();
  await expect(page.getByTestId("otp-identifier")).toBeVisible();
  await page.getByTestId("otp-identifier").fill(email);
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await expect(page.getByTestId("guest-verify-modal")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();
  await page.goto("/profile");
  await expect(page.getByTestId("profile-denied")).toBeVisible();
});

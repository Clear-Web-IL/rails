import { expect, test } from "@playwright/test";
import { chooseSlot, futureSlot } from "./helpers";

const slot = futureSlot({ weekday: 4, week: 3 });

test("lets a guest verify, book and see only the upcoming appointment", async ({
  page,
}) => {
  const email = "guest-" + Date.now() + "@example.test";
  await page.goto("/");
  await page.getByTestId("home-book").click();
  await expect(page).toHaveURL(/\/book$/);
  await expect(page.getByTestId("service-select")).toBeVisible();
  await expect(page.getByTestId("guest-verify-modal")).toBeVisible();
  await expect(page.getByTestId("otp-identifier")).toBeVisible();
  await expect(page.getByTestId("otp-kind")).toHaveCount(0);
  await expect(page.getByTestId("otp-verify")).toHaveCount(0);
  await expect(page.getByTestId("tab-otp")).toBeVisible();
  await page.getByTestId("tab-password").click();
  await expect(page.getByTestId("sign-in-password-submit")).toBeVisible();
  await expect(page.getByTestId("booking-register")).toBeVisible();
  await page.getByTestId("tab-otp").click();
  await page.getByTestId("otp-identifier").fill(email);
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-identifier")).toHaveCount(0);
  await expect(page.getByTestId("otp-sent-to")).toContainText(email);
  await expect(page.getByTestId("otp-resend")).toBeVisible();
  await expect(page.getByTestId("otp-change-identifier")).toBeVisible();
  await expect(page.getByTestId("otp-cooldown")).toBeVisible();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await expect(page.getByTestId("guest-verify-modal")).toHaveCount(0);
  await expect(page.getByTestId("service-select")).toBeVisible();
  await page.getByTestId("service-select").selectOption("cut");
  await page.getByTestId("worker-select").selectOption("noa");
  await page.getByTestId("date-input").fill(slot.date);
  await chooseSlot(page, slot.start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toBeVisible();
  await page.goto("/appointments");
  await expect(page.locator("[data-testid^=appointment-time-]")).toHaveCount(1);
});

test("signs a registered customer in from booking OTP", async ({ page }) => {
  await page.goto("/book");
  await expect(page.getByTestId("guest-verify-modal")).toBeVisible();
  await page.getByTestId("otp-identifier").fill("dana@example.test");
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await expect(page.getByTestId("otp-verify")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await expect(page.getByTestId("guest-verify-modal")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();
});

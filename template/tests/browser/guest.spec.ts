import { expect, test } from "@playwright/test";
import { chooseSlot, futureSlot } from "./helpers";

const slot = futureSlot({ weekday: 4, week: 3 });

test("lets a guest verify, book and see only the upcoming appointment", async ({
  page,
}) => {
  const email = "guest-" + Date.now() + "@example.test";
  await page.goto("/book");
  await expect(page.getByTestId("otp-identifier")).toBeVisible();
  await page.getByTestId("otp-identifier").fill(email);
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await expect(page.getByTestId("service-select")).toBeVisible();
  await page.getByTestId("service-select").selectOption("cut");
  await page.getByTestId("worker-select").selectOption("noa");
  await page.getByTestId("date-input").fill(slot.date);
  await chooseSlot(page, slot.start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toBeVisible();
  await page.goto("/appointments");
  await expect(page.locator("[data-testid^=appointment-time-]")).toHaveCount(1);
  await page.goto("/profile");
  await expect(page.getByTestId("profile-denied")).toBeVisible();
});

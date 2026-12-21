import { expect, test } from "@playwright/test";
import { chooseSlot, signIn, signOut } from "./helpers";

const date = "2027-01-05";
const start = "2027-01-05T10:00:00.000Z";

test("books a customer appointment and shows it on the staff schedule", async ({
  page,
}) => {
  await signIn(page, "local-dana");
  await expect(page.getByTestId("service-select")).toBeVisible();
  await page.getByTestId("service-select").selectOption("cut");
  await page.getByTestId("worker-select").selectOption("noa");
  await page.getByTestId("date-input").fill(date);
  await chooseSlot(page, start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toContainText("12:00");

  await signOut(page);
  await signIn(page, "local-noa");
  await page.getByTestId("schedule-date").fill(date);
  await expect(page.getByTestId("staff-schedule")).toContainText("Cut");
  await expect(page.getByTestId("staff-schedule")).toContainText("12:00");
  await expect(page.getByTestId("staff-schedule")).toContainText("dana");
});

test("recovers when a slot is taken during checkout", async ({ page }) => {
  await signIn(page, "local-yael");
  await page.getByTestId("date-input").fill(date);
  await page.getByTestId("worker-select").selectOption("omar");
  const omarStart = "2027-01-05T10:00:00.000Z";
  await chooseSlot(page, omarStart);

  const taken = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer local-dana",
      "Content-Type": "application/json",
    },
    data: { start: omarStart, serviceId: "cut", workerId: "omar" },
  });
  expect(taken.status()).toBe(201);

  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-error")).toContainText(
    "taken during checkout",
  );
  await expect(page.getByTestId("slot-" + omarStart)).toHaveCount(0);
});

test("shows empty availability for a closed day", async ({ page }) => {
  await signIn(page, "local-dana");
  await page.getByTestId("date-input").fill("2027-01-04");
  await expect(page.getByTestId("no-availability")).toBeVisible();
});

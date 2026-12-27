import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { chooseSlot, futureSlot, signIn, signOut, sessionToken } from "./helpers";

const slot = futureSlot({ weekday: 2 });

test("books a customer appointment and shows it on the staff schedule", async ({
  page,
}) => {
  await signIn(page, "dana");
  await expect(page.getByTestId("service-select")).toBeVisible();
  await page.getByTestId("service-select").selectOption("cut");
  await page.getByTestId("worker-select").selectOption("noa");
  await page.getByTestId("date-input").fill(slot.date);
  await chooseSlot(page, slot.start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toContainText(
    slot.localStart,
  );
  await expect(page.getByTestId("booking-confirmed")).toContainText("Noa");

  await signOut(page);
  await signIn(page, "noa");
  await expect(page.getByTestId("schedule-worker")).toHaveValue("noa");
  await page.getByTestId("schedule-date").fill(slot.date);
  await expect(page.getByTestId("staff-schedule")).toContainText("Cut");
  await expect(page.getByTestId("staff-schedule")).toContainText(slot.localStart);
  await expect(page.getByTestId("staff-schedule")).toContainText(
    existsSync("src/modules/customer-management") ? "Dana" : "Unknown customer",
  );
});

test("recovers when a slot is taken during checkout", async ({ page }) => {
  await signIn(page, "yael");
  await page.getByTestId("date-input").fill(slot.date);
  await page.getByTestId("worker-select").selectOption("omar");
  await chooseSlot(page, slot.start);

  const taken = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: slot.start, serviceId: "cut", workerId: "omar" },
  });
  expect(taken.status()).toBe(201);

  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-error")).toContainText(
    "taken during checkout",
  );
  await expect(page.getByTestId("slot-" + slot.start)).toHaveCount(0);
});

test("shows empty availability for a closed day", async ({ page }) => {
  await signIn(page, "dana");
  await page.getByTestId("date-input").fill(slot.closedDate);
  await expect(page.getByTestId("no-availability")).toBeVisible();
});

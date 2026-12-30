import { expect, test } from "@playwright/test";
import { futureSlot, signIn, signOut, sessionToken } from "./helpers";

const slot = futureSlot({ weekday: 5, week: 3 });

async function clearDate(page: import("@playwright/test").Page, testId: string) {
  await page.getByTestId(testId).evaluate((element) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    setter?.call(input, "");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

test("clears booking slots when the date is cleared and ignores a late response", async ({
  page,
}) => {
  await signIn(page, "dana");
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/availability**", async (route) => {
    const url = route.request().url();
    if (url.includes(slot.date)) await gate;
    await route.continue();
  });
  await page.getByTestId("date-input").fill(slot.date);
  await clearDate(page, "date-input");
  await expect(page.getByTestId("confirm-booking")).toBeDisabled();
  release();
  await expect(page.getByTestId("confirm-booking")).toBeDisabled();
  await expect(page.locator("[data-testid^='slot-']")).toHaveCount(0);
  await page.unroute("**/api/availability**");
  await page.getByTestId("date-input").fill(slot.date);
  await expect(page.getByTestId("slot-" + slot.start)).toBeVisible();
});

test("clears reschedule slots and the staff schedule when the date is cleared", async ({
  page,
}) => {
  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: slot.start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();

  await signIn(page, "dana");
  await page.goto("/appointments");
  await page.getByTestId("reschedule-" + appointment.id).click();
  await expect(page.getByTestId("reschedule-slot-" + slot.start)).toBeVisible();
  await clearDate(page, "reschedule-date");
  await expect(page.getByTestId("confirm-reschedule")).toBeDisabled();
  await expect(page.locator("[data-testid^='reschedule-slot-']")).toHaveCount(0);

  await signOut(page);
  await signIn(page, "admin");
  await page.getByTestId("schedule-date").fill(slot.date);
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toBeVisible();
  await page.getByTestId("staff-move-" + appointment.id).click();
  await expect(page.getByTestId("staff-move-panel")).toBeVisible();
  await clearDate(page, "schedule-date");
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toHaveCount(0);
  await expect(page.getByTestId("staff-move-panel")).toHaveCount(0);
  await expect(page.getByTestId("staff-confirm-move")).toHaveCount(0);

  let releaseSchedule: () => void = () => undefined;
  const scheduleGate = new Promise<void>((resolve) => {
    releaseSchedule = resolve;
  });
  await page.route("**/api/schedules/**", async (route) => {
    if (route.request().url().includes(slot.date)) await scheduleGate;
    await route.continue();
  });
  await page.getByTestId("schedule-date").fill(slot.date);
  await clearDate(page, "schedule-date");
  releaseSchedule();
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toHaveCount(0);
  await page.unroute("**/api/schedules/**");
  await page.getByTestId("schedule-date").fill(slot.date);
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toBeVisible();
});

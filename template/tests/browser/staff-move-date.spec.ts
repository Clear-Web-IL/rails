import { expect, test } from "@playwright/test";
import { futureSlot, signIn, sessionToken } from "./helpers";

const slot = futureSlot({ weekday: 4, week: 6 });
const other = futureSlot({ weekday: 5, week: 6 });

test("lets staff move a booking onto another date", async ({ page }) => {
  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: slot.start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();

  try {
    await signIn(page, "noa");
    await page.getByTestId("schedule-date").fill(slot.date);
    await expect(
      page.getByTestId("schedule-row-" + appointment.id),
    ).toBeVisible();
    await page.getByTestId("staff-move-" + appointment.id).click();
    await expect(page.getByTestId("staff-move-date")).toHaveValue(slot.date);
    await page.getByTestId("staff-move-date").fill(other.date);
    await expect(page.getByTestId("staff-slot-" + other.start)).toBeVisible();
    await page.getByTestId("staff-slot-" + other.start).click();
    await page.getByTestId("staff-confirm-move").click();
    await expect(page.getByTestId("schedule-notice")).toContainText("moved");
    await page.getByTestId("schedule-date").fill(other.date);
    await expect(
      page.getByTestId("schedule-time-" + appointment.id),
    ).toContainText(other.localStart);
  } finally {
    await page.request.post("/api/appointments/" + appointment.id + "/cancel", {
      headers: { Authorization: "Bearer " + (await sessionToken(page, "admin")) + "" },
    });
  }
});

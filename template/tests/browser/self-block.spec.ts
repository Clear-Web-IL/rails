import { expect, test } from "@playwright/test";
import { futureSlot, signIn, signOut, sessionToken } from "./helpers";

const slot = futureSlot({ weekday: 3, week: 5, localHour: 10 });
const earlier = futureSlot({
  date: slot.date,
  localHour: 9,
  localMinute: 45,
});
const later = futureSlot({
  date: slot.date,
  localHour: 10,
  localMinute: 15,
});

test("offers adjacent reschedule slots that the appointment currently occupies", async ({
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

  try {
    await signIn(page, "dana");
    await page.goto("/appointments");
    await page.getByTestId("reschedule-" + appointment.id).click();
    await expect(
      page.getByTestId("reschedule-slot-" + earlier.start),
    ).toBeVisible();
    await expect(
      page.getByTestId("reschedule-slot-" + later.start),
    ).toBeVisible();
    await page.getByTestId("reschedule-slot-" + earlier.start).click();
    await page.getByTestId("confirm-reschedule").click();
    await expect(page.getByTestId("appointments-notice")).toContainText("moved");
    await expect(
      page.getByTestId("appointment-time-" + appointment.id),
    ).toContainText(earlier.localStart);

    await signOut(page);
    await signIn(page, "noa");
    await page.getByTestId("schedule-date").fill(slot.date);
    await page.getByTestId("staff-move-" + appointment.id).click();
    await expect(page.getByTestId("staff-slot-" + slot.start)).toBeVisible();
    await expect(page.getByTestId("staff-slot-" + later.start)).toBeVisible();
    await page.getByTestId("staff-slot-" + later.start).click();
    await page.getByTestId("staff-confirm-move").click();
    await expect(page.getByTestId("schedule-notice")).toContainText("moved");
    await expect(
      page.getByTestId("schedule-time-" + appointment.id),
    ).toContainText(later.localStart);
  } finally {
    await page.request.post("/api/appointments/" + appointment.id + "/cancel", {
      headers: { Authorization: "Bearer " + (await sessionToken(page, "dana")) + "" },
    });
  }
});

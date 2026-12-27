import { expect, test } from "@playwright/test";
import { confirmCancel, futureSlot, signIn, signOut, sessionToken } from "./helpers";

test("lets staff move a booking and hides admin settings from other roles", async ({
  page,
}) => {
  const slot = futureSlot({ weekday: 4 });
  const moved = futureSlot({ date: slot.date, localHour: 13 });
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
  await page.goto("/admin");
  await expect(page.getByTestId("admin-denied")).toBeVisible();
  await page.goto("/schedule");
  await expect(page.getByTestId("schedule-denied")).toBeVisible();

  await signOut(page);
  await signIn(page, "omar");
  await page.goto("/admin");
  await expect(page.getByTestId("admin-denied")).toBeVisible();
  const forbidden = await page.request.patch("/api/services/cut", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "omar")) + "",
      "Content-Type": "application/json",
    },
    data: { durationMinutes: 15 },
  });
  expect(forbidden.status()).toBe(403);

  await signOut(page);
  await signIn(page, "noa");
  await page.getByTestId("schedule-date").fill(slot.date);
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toBeVisible();
  await page.getByTestId("staff-move-" + appointment.id).click();
  await page.getByTestId("staff-slot-" + moved.start).click();
  await page.getByTestId("staff-confirm-move").click();
  await expect(page.getByTestId("schedule-notice")).toContainText("moved");
  await expect(page.getByTestId("schedule-time-" + appointment.id)).toContainText(
    moved.localStart,
  );

  await signOut(page);
  await signIn(page, "dana");
  await page.goto("/appointments");
  await expect(page.getByTestId("appointment-time-" + appointment.id)).toContainText(
    moved.localStart,
  );

  await signOut(page);
  await signIn(page, "noa");
  await page.getByTestId("schedule-date").fill(slot.date);
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toBeVisible();
  await confirmCancel(page, "staff-cancel-" + appointment.id);
  await expect(page.getByTestId("schedule-notice")).toContainText("cancelled");
});

test("lets an administrator change duration without rewriting a stored interval", async ({
  page,
}) => {
  const slot = futureSlot({ weekday: 2, week: 1 });
  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: slot.start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();
  expect(appointment.end).toBe(slot.end);

  await signIn(page, "admin");
  await page.goto("/admin");
  await page.getByTestId("service-duration-cut").fill("45");
  await page.getByTestId("save-service-cut").click();
  await expect(page.getByTestId("admin-notice")).toContainText(
    "Existing appointment intervals stay as stored",
  );

  const stored = await page.request.get("/api/appointments/" + appointment.id, {
    headers: { Authorization: "Bearer " + (await sessionToken(page, "admin")) + "" },
  });
  expect((await stored.json()).end).toBe(slot.end);

  const availability = await page.request.get(
    "/api/availability?serviceId=cut&workerId=noa&date=" + slot.date,
  );
  const slots = (await availability.json()).slots as {
    start: string;
    end: string;
  }[];
  const first = slots[0];
  expect(first).toBeTruthy();
  expect(Date.parse(first.end) - Date.parse(first.start)).toBe(45 * 60_000);

  await page.getByTestId("service-duration-cut").fill("30");
  await page.getByTestId("save-service-cut").click();
  await expect(page.getByTestId("admin-notice")).toBeVisible();
});

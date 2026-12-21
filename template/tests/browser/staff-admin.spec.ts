import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

test("lets staff move a booking and hides admin settings from other roles", async ({
  page,
}) => {
  const date = "2027-01-07";
  const start = "2027-01-07T10:00:00.000Z";
  const moved = "2027-01-07T11:00:00.000Z";
  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer local-dana",
      "Content-Type": "application/json",
    },
    data: { start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();

  await signIn(page, "local-dana");
  await page.goto("/admin");
  await expect(page.getByTestId("admin-denied")).toBeVisible();
  await page.goto("/schedule");
  await expect(page.getByTestId("schedule-denied")).toBeVisible();

  await signOut(page);
  await signIn(page, "local-omar");
  await page.goto("/admin");
  await expect(page.getByTestId("admin-denied")).toBeVisible();
  const forbidden = await page.request.patch("/api/services/cut", {
    headers: {
      Authorization: "Bearer local-omar",
      "Content-Type": "application/json",
    },
    data: { durationMinutes: 15 },
  });
  expect(forbidden.status()).toBe(403);

  await signOut(page);
  await signIn(page, "local-noa");
  await page.getByTestId("schedule-date").fill(date);
  await expect(page.getByTestId("schedule-row-" + appointment.id)).toBeVisible();
  await page.getByTestId("staff-move-" + appointment.id).click();
  await page.getByTestId("staff-slot-" + moved).click();
  await page.getByTestId("staff-confirm-move").click();
  await expect(page.getByTestId("schedule-notice")).toContainText("moved");
  await expect(page.getByTestId("schedule-time-" + appointment.id)).toContainText(
    "13:00",
  );

  await signOut(page);
  await signIn(page, "local-dana");
  await page.goto("/appointments");
  await expect(page.getByTestId("appointment-time-" + appointment.id)).toContainText(
    "13:00",
  );
});

test("lets an administrator change duration without rewriting a stored interval", async ({
  page,
}) => {
  const date = "2027-01-12";
  const start = "2027-01-12T10:00:00.000Z";
  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer local-dana",
      "Content-Type": "application/json",
    },
    data: { start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();
  expect(appointment.end).toBe("2027-01-12T10:30:00.000Z");

  await signIn(page, "local-admin");
  await page.goto("/admin");
  await page.getByTestId("service-duration-cut").fill("45");
  await page.getByTestId("save-service-cut").click();
  await expect(page.getByTestId("admin-notice")).toContainText(
    "Existing appointment intervals stay as stored",
  );

  const stored = await page.request.get("/api/appointments/" + appointment.id, {
    headers: { Authorization: "Bearer local-admin" },
  });
  expect((await stored.json()).end).toBe("2027-01-12T10:30:00.000Z");

  const availability = await page.request.get(
    "/api/availability?serviceId=cut&workerId=noa&date=" + date,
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

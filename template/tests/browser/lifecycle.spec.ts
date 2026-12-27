import { expect, test } from "@playwright/test";
import {
  chooseSlot,
  confirmCancel,
  dayLabel,
  dismissCancel,
  futureSlot,
  signIn,
  signOut,
  sessionToken,
} from "./helpers";

const slot = futureSlot({ weekday: 3 });

test("cancels and reschedules a customer appointment and hides it from another customer", async ({
  page,
}) => {
  await signIn(page, "dana");
  await page.getByTestId("date-input").fill(slot.date);
  await chooseSlot(page, slot.start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toBeVisible();

  await page.getByRole("link", { name: /My appointments|התורים שלי/ }).click();
  const card = page.locator("article[data-testid^='appointment-']").filter({
    hasText: dayLabel(slot.start),
  }).first();
  await expect(card).toContainText("Booked");
  await expect(card).toContainText(slot.localStart);
  const testId = await card.getAttribute("data-testid");
  const id = testId?.replace("appointment-", "") ?? "";
  expect(id).toBeTruthy();

  await page.getByTestId("reschedule-" + id).click();
  await page.getByTestId("reschedule-slot-" + slot.moved).click();
  await page.getByTestId("confirm-reschedule").click();
  await expect(page.getByTestId("appointments-notice")).toContainText("moved");
  await expect(page.getByTestId("appointment-time-" + id)).toContainText(
    slot.localMoved,
  );

  await page.getByTestId("reschedule-" + id).click();
  await page.getByTestId("reschedule-slot-" + slot.start).click();
  const conflict = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "yael")) + "",
      "Content-Type": "application/json",
    },
    data: { start: slot.start, serviceId: "cut", workerId: "noa" },
  });
  expect(conflict.status()).toBe(201);
  await page.getByTestId("confirm-reschedule").click();
  await expect(page.getByTestId("appointments-error")).toBeVisible();
  await expect(page.getByTestId("appointment-time-" + id)).toContainText(
    slot.localMoved,
  );

  await signOut(page);
  await signIn(page, "yael");
  await page.goto("/appointments/" + id);
  await expect(page.getByTestId("appointment-detail-error")).toContainText(
    "Appointment not found",
  );
  await expect(page.getByTestId("detail-cancel")).toHaveCount(0);
  const hidden = await page.request.post("/api/appointments/" + id + "/cancel", {
    headers: { Authorization: "Bearer " + (await sessionToken(page, "yael")) + "" },
  });
  expect(hidden.status()).toBe(404);

  await signOut(page);
  await signIn(page, "dana");
  await page.getByRole("link", { name: /My appointments|התורים שלי/ }).click();
  await dismissCancel(page, "cancel-" + id);
  await expect(page.getByTestId("appointment-status-" + id)).toContainText(
    "Booked",
  );
  await confirmCancel(page, "cancel-" + id);
  await expect(page.getByTestId("appointment-status-" + id)).toContainText(
    "Cancelled",
  );

  const freed = await page.request.get(
    "/api/availability?serviceId=cut&workerId=noa&date=" + slot.date,
  );
  const slots = (await freed.json()).slots as { start: string }[];
  expect(slots.some((item) => item.start === slot.moved)).toBe(true);
});

test("rejects a late cancellation and keeps the original appointment", async ({
  page,
}) => {
  const weekday = jerusalemWeekday(new Date());
  const soon = soonSlot();
  await page.request.patch("/api/settings", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
      "Content-Type": "application/json",
    },
    data: { changeCutoffMinutes: 120 },
  });
  await page.request.put("/api/workers/noa/hours", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
      "Content-Type": "application/json",
    },
    data: {
      hours: [...new Set([2, 3, 4, 5, 6, weekday])].map((day) => ({
        weekday: day,
        startMinute: day === weekday ? 0 : 540,
        endMinute: day === weekday ? 24 * 60 : 1020,
      })),
    },
  });

  const created = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: soon.start, serviceId: "cut", workerId: "noa" },
  });
  expect(created.status()).toBe(201);
  const appointment = await created.json();

  try {
    await signIn(page, "dana");
    await page.goto("/appointments");
    await expect(page.getByTestId("cancel-" + appointment.id)).toHaveCount(0);
    await expect(
      page.getByTestId("change-closed-" + appointment.id),
    ).toBeVisible();
    const rejected = await page.request.post(
      "/api/appointments/" + appointment.id + "/cancel",
      { headers: { Authorization: "Bearer " + (await sessionToken(page, "dana")) + "" } },
    );
    expect(rejected.status()).toBe(409);
    await expect(
      page.getByTestId("appointment-status-" + appointment.id),
    ).toContainText("Booked");
  } finally {
    await page.request.patch("/api/settings", {
      headers: {
        Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
        "Content-Type": "application/json",
      },
      data: { changeCutoffMinutes: 0 },
    });
    await page.request.post(
      "/api/appointments/" + appointment.id + "/cancel",
      { headers: { Authorization: "Bearer " + (await sessionToken(page, "admin")) + "" } },
    );
    await page.request.put("/api/workers/noa/hours", {
      headers: {
        Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
        "Content-Type": "application/json",
      },
      data: {
        hours: [2, 3, 4, 5, 6].map((day) => ({
          weekday: day,
          startMinute: 540,
          endMinute: 1020,
        })),
      },
    });
  }
});

function jerusalemWeekday(now: Date) {
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    weekday: "short",
  }).format(now);
  return { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[label] ?? 1;
}

function soonSlot() {
  const start = new Date(Date.now() + 30 * 60_000);
  start.setUTCSeconds(0, 0);
  const minutes = start.getUTCMinutes();
  start.setUTCMinutes(minutes + ((15 - (minutes % 15)) % 15));
  return { start: start.toISOString() };
}

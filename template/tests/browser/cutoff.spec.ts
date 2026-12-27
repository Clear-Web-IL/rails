import { expect, test } from "@playwright/test";
import { futureSlot, signIn, signOut, sessionToken } from "./helpers";

test("hides change actions after the configured cutoff and the server rejects them", async ({
  page,
}) => {
  const soon = soonSlot();
  const later = futureSlot({ weekday: 4, week: 4 });
  const weekday = jerusalemWeekday(new Date(soon.start));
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
  const near = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: soon.start, serviceId: "cut", workerId: "noa" },
  });
  expect(near.status()).toBe(201);
  const nearAppointment = await near.json();
  const far = await page.request.post("/api/appointments", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "dana")) + "",
      "Content-Type": "application/json",
    },
    data: { start: later.start, serviceId: "cut", workerId: "noa" },
  });
  expect(far.status()).toBe(201);
  const farAppointment = await far.json();

  try {
    await signIn(page, "dana");
    await page.goto("/appointments");
    await expect(page.getByTestId("cancel-" + farAppointment.id)).toBeEnabled();
    await expect(page.getByTestId("reschedule-" + farAppointment.id)).toBeEnabled();
    await expect(page.getByTestId("cancel-" + nearAppointment.id)).toHaveCount(0);
    await expect(
      page.getByTestId("reschedule-" + nearAppointment.id),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("change-closed-" + nearAppointment.id),
    ).toBeVisible();
    const rejected = await page.request.post(
      "/api/appointments/" + nearAppointment.id + "/cancel",
      { headers: { Authorization: "Bearer " + (await sessionToken(page, "dana")) + "" } },
    );
    expect(rejected.status()).toBe(409);

    await signOut(page);
    await signIn(page, "noa");
    await page.getByTestId("schedule-date").fill(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jerusalem",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(soon.start)),
    );
    await expect(
      page.getByTestId("staff-cancel-" + nearAppointment.id),
    ).toHaveCount(0);
    await expect(page.getByTestId("staff-move-" + nearAppointment.id)).toHaveCount(
      0,
    );
    await expect(
      page.getByTestId("staff-change-closed-" + nearAppointment.id),
    ).toBeVisible();
  } finally {
    await page.request.patch("/api/settings", {
      headers: {
        Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
        "Content-Type": "application/json",
      },
      data: { changeCutoffMinutes: 0 },
    });
    await page.request.post(
      "/api/appointments/" + nearAppointment.id + "/cancel",
      { headers: { Authorization: "Bearer " + (await sessionToken(page, "admin")) + "" } },
    );
    await page.request.post(
      "/api/appointments/" + farAppointment.id + "/cancel",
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

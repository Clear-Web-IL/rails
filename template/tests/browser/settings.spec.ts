import { expect, test } from "@playwright/test";
import { futureSlot, signIn, signOut, sessionToken } from "./helpers";

const defaults = {
  bookingEnabled: true,
  cancellationEnabled: true,
  rescheduleEnabled: true,
  changeCutoffMinutes: 0,
  workerMode: "multiple",
};

async function saveSettings(
  page: import("@playwright/test").Page,
  data: typeof defaults,
) {
  const response = await page.request.patch("/api/settings", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "admin")) + "",
      "Content-Type": "application/json",
    },
    data,
  });
  expect(response.status()).toBe(200);
}

test("lets an administrator disable booking and hides cancel when cancellation is off", async ({
  page,
}) => {
  const slot = futureSlot({ weekday: 3, week: 2 });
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
    await signIn(page, "admin");
    await page.goto("/admin");
    await expect(page.getByTestId("capability-table")).toBeVisible();
    await page.getByTestId("setting-booking").uncheck();
    await page.getByTestId("setting-cancellation").uncheck();
    await page.getByTestId("save-capabilities").click();
    await expect(page.getByTestId("admin-notice")).toContainText(
      "Existing appointments stay stored",
    );

    await signOut(page);
    await signIn(page, "dana");
    await page.goto("/book");
    await expect(page.getByTestId("booking-disabled")).toBeVisible();
    await page.goto("/appointments");
    await expect(
      page.getByTestId("appointment-status-" + appointment.id),
    ).toContainText("Booked");
    await expect(page.getByTestId("cancel-" + appointment.id)).toHaveCount(0);
    await expect(page.getByTestId("reschedule-" + appointment.id)).toBeVisible();
  } finally {
    await saveSettings(page, defaults);
  }
});

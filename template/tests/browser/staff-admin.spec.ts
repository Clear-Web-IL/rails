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
  await page.getByTestId("tab-services").click();
  await page.getByTestId("tab-cut").click();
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

test("lets an administrator save service price, image and description", async ({
  page,
}) => {
  await signIn(page, "admin");
  await page.goto("/admin");
  await page.getByTestId("tab-services").click();
  await page.getByTestId("tab-cut").click();
  await page.getByTestId("service-cut-price").fill("80");
  await page.getByTestId("service-cut-image").fill("https://example.test/cut.png");
  await page.getByTestId("service-cut-description").fill("Classic haircut.");
  await page.getByTestId("save-service-cut").click();
  await expect(page.getByTestId("admin-notice")).toContainText("Service updated");

  try {
    await signOut(page);
    await page.goto("/services");
    await expect(page.getByTestId("service-cut")).toContainText("80");
    await expect(page.getByTestId("service-cut")).toContainText("Classic haircut.");
    await expect(page.getByTestId("service-image-preview-cut")).toHaveAttribute(
      "src",
      "https://example.test/cut.png",
    );

    await page.goto("/book");
    await expect(page.getByTestId("service-profile-cut")).toContainText("80");
    await expect(page.getByTestId("service-profile-cut")).toContainText(
      "Classic haircut.",
    );
  } finally {
    await page.request.patch("/api/services/cut", {
      headers: {
        Authorization: "Bearer " + (await sessionToken(page, "admin")),
        "Content-Type": "application/json",
      },
      data: { price: 0, image: "", description: "" },
    });
  }
});

test("lets an administrator save worker phone, image and bio", async ({
  page,
}) => {
  await signIn(page, "admin");
  await page.goto("/admin");
  await page.getByTestId("tab-workers").click();
  await page.getByTestId("worker-noa-phone").fill("050-5555555");
  await page.getByTestId("worker-noa-image").fill("https://example.test/noa.png");
  await page.getByTestId("worker-noa-bio").fill("Senior barber.");
  await page.getByTestId("save-worker-noa").click();
  await expect(page.getByTestId("admin-notice")).toContainText("Worker updated");

  await signOut(page);
  await signIn(page, "dana");
  await page.goto("/book");
  await expect(page.getByTestId("worker-profile-noa")).toContainText("050-5555555");
  await expect(page.getByTestId("worker-profile-noa")).toContainText("Senior barber.");
  await expect(page.getByTestId("worker-image-preview-noa")).toHaveAttribute(
    "src",
    "https://example.test/noa.png",
  );

  await page.request.patch("/api/workers/noa", {
    headers: {
      Authorization: "Bearer " + (await sessionToken(page, "admin")),
      "Content-Type": "application/json",
    },
    data: { phone: "", image: "", bio: "" },
  });
});

test("shows one worker at a time on the admin workers tab", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin");
  await page.getByTestId("tab-workers").click();
  await expect(page.getByTestId("tab-noa")).toBeVisible();
  await expect(page.getByTestId("worker-form-noa")).toBeVisible();
  await expect(page.getByTestId("worker-form-omar")).toBeHidden();
  await page.getByTestId("tab-omar").click();
  await expect(page.getByTestId("worker-form-omar")).toBeVisible();
  await expect(page.getByTestId("hours-form-omar")).toBeVisible();
  await expect(page.getByTestId("worker-form-noa")).toBeHidden();
});

async function removeNamedCatalog(
  page: import("@playwright/test").Page,
  kind: "services" | "workers",
  name: string,
) {
  const token = await sessionToken(page, "admin");
  const listed = await page.request.get("/api/" + kind);
  const body = (await listed.json()) as {
    services?: { id: string; name: string }[];
    workers?: { id: string; name: string }[];
  };
  const items = kind === "services" ? (body.services ?? []) : (body.workers ?? []);
  for (const item of items) {
    if (item.name === name) {
      await page.request.delete("/api/" + kind + "/" + item.id, {
        headers: { Authorization: "Bearer " + token },
      });
    }
  }
}

test("lets an administrator add and remove a service and a worker", async ({
  page,
}) => {
  await removeNamedCatalog(page, "services", "Beard trim");
  await removeNamedCatalog(page, "workers", "Leah");
  try {
    await signIn(page, "admin");
    await page.goto("/admin");
    await page.getByTestId("tab-services").click();
    await page.getByTestId("add-service").click();
    await page.getByTestId("new-service-name").fill("Beard trim");
    await page.getByTestId("new-service-name-he").fill("עיצוב זקן");
    await page.getByTestId("new-service-duration").fill("20");
    await page.getByTestId("create-service").click();
    await expect(page.getByTestId("admin-notice")).toContainText("Service added");
    await expect(page.getByRole("tab", { name: "Beard trim" })).toBeVisible();

    await page.getByTestId("tab-workers").click();
    await page.getByTestId("add-worker").click();
    await page.getByTestId("new-worker-name").fill("Leah");
    await page.getByTestId("new-worker-name-he").fill("לאה");
    await page.getByTestId("create-worker").click();
    await expect(page.getByTestId("admin-notice")).toContainText("Worker added");
    await expect(page.getByRole("tab", { name: "Leah" })).toBeVisible();
    await page.getByRole("tab", { name: "Leah" }).click();

    await page.getByRole("button", { name: "Remove worker" }).click();
    await page.getByTestId("confirm-remove-worker").click();
    await expect(page.getByTestId("admin-notice")).toContainText("Worker removed");
    await expect(page.getByRole("tab", { name: "Leah" })).toHaveCount(0);

    await page.getByTestId("tab-services").click();
    await page.getByRole("tab", { name: "Beard trim" }).click();
    await page.getByRole("button", { name: "Remove service" }).click();
    await page.getByTestId("confirm-remove-service").click();
    await expect(page.getByTestId("admin-notice")).toContainText("Service removed");
    await expect(page.getByRole("tab", { name: "Beard trim" })).toHaveCount(0);
  } finally {
    await removeNamedCatalog(page, "services", "Beard trim");
    await removeNamedCatalog(page, "workers", "Leah");
  }
});

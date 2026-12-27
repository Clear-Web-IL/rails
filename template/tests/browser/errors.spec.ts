import { expect, test } from "@playwright/test";
import {
  chooseSlot,
  confirmCancel,
  dayLabel,
  futureSlot,
  signIn,
} from "./helpers";

test("shows a field error before sending an empty sign-in", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByTestId("sign-in-password-submit").click();
  await expect(page.getByTestId("sign-in-error")).toBeVisible();
});

test("shows password sign-in only", async ({ page }) => {
  await page.goto("/book");
  await expect(page.getByText(/Local demo|הדגמה מקומית/)).toHaveCount(0);
  await page.goto("/sign-in");
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
  await expect(page.getByTestId("sign-in-password")).toBeVisible();
  await expect(page.getByTestId("otp-identifier")).toBeVisible();
  await expect(page.getByRole("textbox", { name: /token|אסימון/i })).toHaveCount(0);
});

test("signs a registered customer in with OTP", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByTestId("otp-identifier").fill("dana@example.test");
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();
});

test("rejects a short registration password before creating an account", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByTestId("otp-identifier").fill("short-pass-" + Date.now() + "@example.test");
  await page.getByTestId("otp-send").click();
  await expect(page.getByTestId("otp-hint")).toBeVisible();
  await page.getByTestId("otp-verify").click();
  await page.getByTestId("register-password").fill("short");
  await page.getByTestId("register-submit").click();
  await expect(page.getByTestId("register-error")).toBeVisible();
});

test("shows a localized missing page", async ({ page }) => {
  await page.goto("/missing-page");
  await expect(page.getByRole("heading", { name: /Page not found|העמוד לא נמצא/ })).toBeVisible();
});

test("shows a Hebrew missing page in RTL", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByTestId("language-switch").selectOption("he");
  await page.goto("/missing-page");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "העמוד לא נמצא" })).toBeVisible();
});

test("acknowledges recovery without claiming delivery", async ({ page }) => {
  await page.goto("/recover");
  await page.getByTestId("recover-email").fill("unknown-browser@example.test");
  await page.getByTestId("recover-submit").click();
  await expect(page.getByTestId("recover-message")).toContainText(
    /If that email is registered|אם הדוא״ל רשום/,
  );
  await expect(page.getByTestId("recover-error")).toHaveCount(0);
});

test("keeps a cancelled appointment when the following refresh fails", async ({
  page,
}) => {
  const slot = futureSlot({ weekday: 5, week: 2 });
  await signIn(page, "dana");
  await page.getByTestId("date-input").fill(slot.date);
  await chooseSlot(page, slot.start);
  await page.getByTestId("confirm-booking").click();
  await expect(page.getByTestId("booking-confirmed")).toBeVisible();

  await page.getByRole("link", { name: /My appointments|התורים שלי/ }).click();
  const card = page.locator("article[data-testid^='appointment-']").filter({
    hasText: dayLabel(slot.start),
  }).first();
  await expect(card).toContainText(/Booked|הוזמן/);
  const testId = await card.getAttribute("data-testid");
  const id = testId?.replace("appointment-", "") ?? "";
  expect(id).toBeTruthy();

  await page.route("**/api/appointments", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Request failed", code: "unexpected" }),
      });
      return;
    }
    await route.continue();
  });
  await confirmCancel(page, "cancel-" + id);
  await expect(page.getByTestId("appointments-notice")).toContainText(
    /cancelled|בוטל/,
  );
  await expect(page.getByTestId("appointments-error")).toContainText(
    /change was saved|השינוי נשמר/,
  );
  await expect(card).toContainText(/Cancelled|בוטל/);
});

test("rejects an incomplete contact form before delivery", async ({ page }) => {
  await page.goto("/contact");
  const submit = page.getByTestId("contact-submit");
  const disabled = page.getByTestId("contact-disabled");
  await expect(submit.or(disabled)).toBeVisible();
  if (await submit.count()) {
    await submit.click();
    await expect(page.getByTestId("contact-error")).toBeVisible();
    await expect(page.getByTestId("contact-sent")).toHaveCount(0);
  } else {
    await expect(disabled).toBeVisible();
  }
});

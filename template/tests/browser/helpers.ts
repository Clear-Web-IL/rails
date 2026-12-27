import { expect, type Page } from "@playwright/test";
import {
  futureSlot,
  weekdayInZone,
} from "../../scripts/example-slot.mjs";
import { localAccounts } from "@/src/modules/authentication/infrastructure/seed";

export { futureSlot, weekdayInZone, localAccounts };

export type LocalAccountName = keyof typeof localAccounts;

export function dayLabel(iso: string, timeZone = "Asia/Jerusalem") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export async function sessionToken(page: Page, name: LocalAccountName) {
  const account = localAccounts[name];
  const response = await page.request.post("/api/auth/sign-in", {
    data: { identifier: account.email, password: account.password },
  });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { token: string };
  return body.token;
}

export async function signIn(page: Page, name: LocalAccountName) {
  const account = localAccounts[name];
  await page.goto("/sign-in");
  await page.getByTestId("sign-in-email").fill(account.email);
  await page.getByTestId("sign-in-password").fill(account.password);
  await page.getByTestId("sign-in-password-submit").click();
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: /Sign out|יציאה/ }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByTestId("sign-in-password-submit")).toBeVisible();
}

export async function chooseSlot(page: Page, start: string) {
  const slot = page.getByTestId("slot-" + start);
  await expect(slot).toBeVisible();
  await slot.click();
}

export async function confirmCancel(page: Page, testId: string) {
  await page.getByTestId(testId).click();
  await page.getByTestId("confirm-dialog-accept").click();
}

export async function dismissCancel(page: Page, testId: string) {
  await page.getByTestId(testId).click();
  await page.getByTestId("confirm-dialog-cancel").click();
}

import { expect, type Page } from "@playwright/test";
import {
  futureSlot,
  weekdayInZone,
} from "../../scripts/example-slot.mjs";

export { futureSlot, weekdayInZone };

export function dayLabel(iso: string, timeZone = "Asia/Jerusalem") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export async function signIn(page: Page, token: string) {
  await page.goto("/sign-in");
  await page.getByTestId("sign-in-token").waitFor();
  await page.getByTestId("sign-in-token").fill(token);
  await page.getByTestId("sign-in-submit").click();
  await expect(page.getByRole("button", { name: /Sign out|יציאה/ })).toBeVisible();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: /Sign out|יציאה/ }).click();
  await expect(page.getByTestId("sign-in-submit")).toBeVisible();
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

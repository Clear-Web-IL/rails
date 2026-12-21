import { expect, type Page } from "@playwright/test";

export async function signIn(page: Page, token: string) {
  await page.goto("/");
  await page.getByTestId("sign-in-token").fill(token);
  await page.getByTestId("sign-in-submit").click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByTestId("sign-in-submit")).toBeVisible();
}

export async function chooseSlot(page: Page, start: string) {
  const slot = page.getByTestId("slot-" + start);
  await expect(slot).toBeVisible();
  await slot.click();
}

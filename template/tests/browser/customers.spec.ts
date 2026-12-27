import { expect, test } from "@playwright/test";
import { signIn, signOut, sessionToken } from "./helpers";

test("lets a customer edit their profile and hides it from other roles", async ({
  page,
}) => {
  await signIn(page, "dana");
  await page.getByRole("link", { name: /Profile|פרופיל/ }).click();
  await expect(page.getByTestId("profile-name")).toHaveValue(/Dana/);
  await page.getByTestId("profile-name").fill("Dana Browser");
  await page.getByTestId("profile-save").click();
  await expect(page.getByTestId("profile-notice")).toContainText("saved");
  await signOut(page);

  await signIn(page, "yael");
  const hidden = await page.request.get("/api/customers/dana", {
    headers: { Authorization: "Bearer " + (await sessionToken(page, "yael")) + "" },
  });
  expect(hidden.status()).toBe(404);
  await signOut(page);

  await signIn(page, "noa");
  await page.goto("/profile");
  await expect(page.getByTestId("profile-denied")).toBeVisible();
  await signOut(page);

  await signIn(page, "admin");
  await page.getByRole("link", { name: /Customers|לקוחות/ }).click();
  await expect(page.getByTestId("customer-dana")).toContainText("Dana Browser");
});

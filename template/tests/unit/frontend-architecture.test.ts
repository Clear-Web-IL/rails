import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("keeps the about route as a thin adapter to AboutView", () => {
  const page = readFileSync("app/(site)/about/page.tsx", "utf8");
  expect(page).toContain('from "@/frontend/website/views/AboutView"');
  expect(page).not.toMatch(/useState|useEffect|fetch\(/);
  const view = readFileSync("src/frontend/website/views/AboutView.tsx", "utf8");
  expect(view).toContain("AboutHero");
  expect(view).toContain("OurStory");
  expect(view).toContain("OurValues");
  expect(view).toContain("ContactCTA");
});

it("ships the mandatory frontend specification", () => {
  expect(existsSync("FRONTEND_ARCHITECTURE.md")).toBe(true);
  expect(readFileSync("AGENTS.md", "utf8")).toContain("FRONTEND_ARCHITECTURE.md");
});

it("keeps Modal in the shared UI primitives", () => {
  expect(existsSync("src/frontend/components/ui/Modal.tsx")).toBe(true);
  expect(readFileSync("src/frontend/components/ui/index.ts", "utf8")).toContain(
    'export { Modal } from "./Modal"',
  );
  const modal = readFileSync("src/frontend/components/ui/Modal.tsx", "utf8");
  expect(modal).not.toMatch(/features\//);
});

it("keeps Tabs in the shared UI primitives", () => {
  expect(existsSync("src/frontend/components/ui/Tabs.tsx")).toBe(true);
  expect(readFileSync("src/frontend/components/ui/index.ts", "utf8")).toContain(
    'export { Tabs } from "./Tabs"',
  );
  const tabs = readFileSync("src/frontend/components/ui/Tabs.tsx", "utf8");
  expect(tabs).not.toMatch(/features\//);
});

it("keeps booking UI in the appointment feature public interface", () => {
  if (!existsSync("src/frontend/features/appointment-management/public.ts")) return;
  const page = readFileSync("app/(customer)/book/page.tsx", "utf8");
  expect(page).toContain(
    'from "@/frontend/features/appointment-management/public"',
  );
  expect(
    existsSync("src/frontend/features/appointment-management/hooks/useBooking.ts"),
  ).toBe(true);
  expect(
    existsSync("src/frontend/features/appointment-management/api/appointments.api.ts"),
  ).toBe(true);
  expect(
    existsSync("src/frontend/features/appointment-management/components/ScheduleTable.tsx"),
  ).toBe(true);
  const view = readFileSync(
    "src/frontend/features/appointment-management/views/BookingView.tsx",
    "utf8",
  );
  expect(view).toContain("BookingAuthPanel");
  expect(view).toContain("Modal");
});

it("keeps sign-in presentation in the authentication feature", () => {
  if (!existsSync("src/frontend/features/authentication/public.ts")) return;
  expect(
    existsSync("src/frontend/features/authentication/components/SignInForm.tsx"),
  ).toBe(true);
  const view = readFileSync(
    "src/frontend/features/authentication/views/SignInView.tsx",
    "utf8",
  );
  expect(view).toContain("SignInForm");
  expect(view).not.toContain("GuestVerifyForm");
  expect(view).not.toContain("Tabs");
});

it("sends a newly registered customer to the same destination as sign-in", () => {
  if (!existsSync("src/frontend/composition/AuthViews.tsx")) return;
  const source = readFileSync("src/frontend/composition/AuthViews.tsx", "utf8");
  expect(source).toContain('afterRegister={destination("customer")}');
});

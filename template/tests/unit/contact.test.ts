import { expect, it } from "vitest";
import {
  contactEnabled,
  deliverContact,
  resetContactLimits,
} from "@/src/core/contact";

it("hides contact delivery when it is not configured", () => {
  const previous = process.env.CONTACT_DELIVERY;
  delete process.env.CONTACT_DELIVERY;
  expect(contactEnabled()).toBe(false);
  expect(
    deliverContact(
      { name: "Dana", email: "dana@example.com", message: "Hello" },
      "test",
    ).status,
  ).toBe(404);
  if (previous === undefined) delete process.env.CONTACT_DELIVERY;
  else process.env.CONTACT_DELIVERY = previous;
});

it("delivers a valid contact message and rate-limits repeats", () => {
  const previous = process.env.CONTACT_DELIVERY;
  process.env.CONTACT_DELIVERY = "memory";
  resetContactLimits();
  expect(
    deliverContact(
      { name: "Dana", email: "dana@example.com", message: "Hello" },
      "rate",
    ).status,
  ).toBe(202);
  for (let i = 0; i < 4; i += 1) {
    deliverContact(
      { name: "Dana", email: "dana@example.com", message: "Hello" },
      "rate",
    );
  }
  expect(
    deliverContact(
      { name: "Dana", email: "dana@example.com", message: "Hello" },
      "rate",
    ).status,
  ).toBe(429);
  expect(deliverContact({ name: "", email: "bad", message: "" }, "bad").status).toBe(
    400,
  );
  if (previous === undefined) delete process.env.CONTACT_DELIVERY;
  else process.env.CONTACT_DELIVERY = previous;
});

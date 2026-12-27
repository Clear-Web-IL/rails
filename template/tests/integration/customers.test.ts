import { sessionToken } from "../session";
import { expect, it } from "vitest";
import { GET as listCustomers } from "../../app/api/customers/route";
import {
  GET as getOwn,
  PATCH as updateOwn,
} from "../../app/api/customers/me/route";
import {
  GET as getCustomer,
  PATCH as updateCustomer,
} from "../../app/api/customers/[id]/route";

const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});

const params = (id: string) => ({ params: Promise.resolve({ id }) });

it("authorizes customer profile reads and writes", async () => {
  expect(
    (await getOwn(new Request("http://localhost/api/customers/me"))).status,
  ).toBe(401);

  const own = await getOwn(
    new Request("http://localhost/api/customers/me", {
      headers: json(await sessionToken("dana")),
    }),
  );
  expect(own.status).toBe(200);
  expect(await own.json()).toMatchObject({ id: "dana", displayName: "Dana" });

  const hidden = await getCustomer(
    new Request("http://localhost/api/customers/yael", {
      headers: json(await sessionToken("dana")),
    }),
    params("yael"),
  );
  expect(hidden.status).toBe(404);

  const worker = await getOwn(
    new Request("http://localhost/api/customers/me", {
      headers: json(await sessionToken("noa")),
    }),
  );
  expect(worker.status).toBe(403);

  const listed = await listCustomers(
    new Request("http://localhost/api/customers", {
      headers: json(await sessionToken("admin")),
    }),
  );
  expect(listed.status).toBe(200);
  expect(await listed.json()).toMatchObject({
    profiles: expect.arrayContaining([
      expect.objectContaining({ id: "dana" }),
      expect.objectContaining({ id: "yael" }),
    ]),
  });

  const deniedList = await listCustomers(
    new Request("http://localhost/api/customers", {
      headers: json(await sessionToken("dana")),
    }),
  );
  expect(deniedList.status).toBe(403);

  const saved = await updateOwn(
    new Request("http://localhost/api/customers/me", {
      method: "PATCH",
      headers: json(await sessionToken("dana")),
      body: JSON.stringify({ displayName: "Dana Cohen" }),
    }),
  );
  expect(saved.status).toBe(200);
  expect(await saved.json()).toMatchObject({ displayName: "Dana Cohen" });

  const hijack = await updateCustomer(
    new Request("http://localhost/api/customers/dana", {
      method: "PATCH",
      headers: json(await sessionToken("yael")),
      body: JSON.stringify({ displayName: "Hijack" }),
    }),
    params("dana"),
  );
  expect(hijack.status).toBe(404);

  const invalid = await updateOwn(
    new Request("http://localhost/api/customers/me", {
      method: "PATCH",
      headers: json(await sessionToken("dana")),
      body: JSON.stringify({ displayName: "" }),
    }),
  );
  expect(invalid.status).toBe(400);

  const unchanged = await getOwn(
    new Request("http://localhost/api/customers/me", {
      headers: json(await sessionToken("dana")),
    }),
  );
  expect(await unchanged.json()).toMatchObject({ displayName: "Dana Cohen" });

  const adminSave = await updateCustomer(
    new Request("http://localhost/api/customers/yael", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ phone: "050-1111111" }),
    }),
    params("yael"),
  );
  expect(adminSave.status).toBe(200);
  expect(await adminSave.json()).toMatchObject({
    id: "yael",
    phone: "050-1111111",
  });
});

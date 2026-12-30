import type { Sql } from "postgres";
import { hashPassword } from "@/src/modules/authentication/infrastructure/password";
import { barbershop } from "@/src/composition/barbershop";

export async function attachLocalAccounts(client: Sql) {
  if (process.env.NODE_ENV === "production") return;
  const identities = await client`select to_regclass('public.identities') as name`;
  const identifiers = await client`
    select to_regclass('public.identity_identifiers') as name
  `;
  if (!identities[0]?.name || !identifiers[0]?.name) return;
  for (const identity of barbershop.identities) {
    const passwordHash = await hashPassword(identity.password);
    await client`
      update identities
      set email = ${identity.email}, password_hash = ${passwordHash}
      where id = ${identity.principal.id}
        and (password_hash is null or email is null)
    `;
    await client`
      insert into identity_identifiers (id, identity_id, kind, value, verified_at)
      values (
        ${identity.principal.id + "-email"},
        ${identity.principal.id},
        ${"email"},
        ${identity.email},
        ${0}
      )
      on conflict (kind, value) do nothing
    `;
  }
}

export async function seedBarbershop(client: Sql) {
  await client`
    insert into business (id, time_zone)
    values ('default', ${barbershop.timeZone})
    on conflict (id) do nothing
  `;
  for (const service of barbershop.services) {
    await client`
      insert into services (id, name, name_he, duration_minutes)
      values (
        ${service.id},
        ${service.name},
        ${service.names.he},
        ${service.durationMinutes}
      )
      on conflict (id) do nothing
    `;
  }
  for (const worker of barbershop.workers) {
    await client`
      insert into workers (id, name, name_he)
      values (${worker.id}, ${worker.name}, ${worker.names.he})
      on conflict (id) do nothing
    `;
    for (const hours of worker.hours) {
      await client`
        insert into worker_hours (worker_id, weekday, start_minute, end_minute)
        values (
          ${worker.id},
          ${hours.weekday},
          ${hours.startMinute},
          ${hours.endMinute}
        )
        on conflict (worker_id, weekday) do nothing
      `;
    }
  }
  for (const profile of barbershop.profiles) {
    await client`
      insert into customers (id, display_name, phone)
      values (${profile.id}, ${profile.displayName}, ${profile.phone})
      on conflict (id) do nothing
    `;
  }
  for (const identity of barbershop.identities) {
    await client`
      insert into identities (id, role)
      values (
        ${identity.principal.id},
        ${identity.principal.role}
      )
      on conflict (id) do nothing
    `;
    for (const workerId of identity.principal.workerIds) {
      await client`
        insert into staff_assignments (identity_id, worker_id)
        values (${identity.principal.id}, ${workerId})
        on conflict (identity_id, worker_id) do nothing
      `;
    }
  }
  await attachLocalAccounts(client);
}

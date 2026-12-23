import type { Sql } from "postgres";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";
import { barbershop } from "@/src/composition/barbershop";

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
      insert into identities (id, role, token_hash)
      values (
        ${identity.principal.id},
        ${identity.principal.role},
        ${hashToken(identity.token)}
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
}

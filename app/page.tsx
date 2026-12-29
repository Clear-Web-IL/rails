import { connection } from "next/server";

import { getInjection } from "@/di/container";

export default async function HomePage() {
  await connection();
  const health = await getInjection("IGetHealthController")();
  const catalog = await getInjection("IGetServicesController")();
  const staff = await getInjection("IGetWorkersController")();

  return (
    <main>
      <h1>Rails</h1>
      <p>Clean Architecture skeleton for the appointment booking product.</p>
      <p>
        Health: {health.status} at {health.checkedAt}
      </p>
      <p>Time zone: {catalog.timeZone}</p>
      <h2>Services</h2>
      <ul>
        {catalog.services.map((service) => (
          <li key={service.id}>
            {service.names.en} · {service.durationMinutes} min · {service.price}
          </li>
        ))}
      </ul>
      <h2>Workers</h2>
      <ul>
        {staff.workers.map((worker) => (
          <li key={worker.id}>{worker.names.en}</li>
        ))}
      </ul>
    </main>
  );
}

import { cookies } from "next/headers";

import { sessionCookieName } from "@/app/api/_lib/session";
import { getInjection } from "@/di/container";
import { AuthenticationError } from "@/src/entities/errors/common";
import { calendarDateInTimeZone } from "@/src/entities/models/zoned-time";

import { BookingForm } from "./_booking/booking-form";

export default async function HomePage() {
  const sessionId = (await cookies()).get(sessionCookieName)?.value;
  const principal = sessionId
    ? getInjection("IGetPrincipalController")(sessionId).catch((error: unknown) => {
        if (error instanceof AuthenticationError) return null;
        throw error;
      })
    : null;
  const [health, catalog, staff, settings, caller] = await Promise.all([
    getInjection("IGetHealthController")(),
    getInjection("IGetServicesController")(),
    getInjection("IGetWorkersController")(),
    getInjection("IGetSettingsUseCase")(),
    principal,
  ]);

  return (
    <main>
      <h1>Rails</h1>
      <h2>Book an appointment</h2>
      <p>Time zone: {catalog.timeZone}</p>
      <BookingForm
        services={catalog.services.map(({ id, names, durationMinutes, price }) => ({
          id,
          names,
          durationMinutes,
          price,
        }))}
        workers={staff.workers.map(({ id, names, serviceIds }) => ({ id, names, serviceIds }))}
        timeZone={catalog.timeZone}
        workerMode={settings.workerMode}
        today={calendarDateInTimeZone(Date.parse(health.checkedAt), catalog.timeZone)}
        signedIn={caller !== null}
      />
      <p>
        Health: {health.status} at {health.checkedAt}
      </p>
    </main>
  );
}

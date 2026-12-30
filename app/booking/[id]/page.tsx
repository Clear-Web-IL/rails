import { getInjection } from "@/di/container";

import { BookingConfirmation } from "../../_booking/booking-confirmation";

export default async function ConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [catalog, staff] = await Promise.all([
    getInjection("IGetServicesController")(),
    getInjection("IGetWorkersController")(),
  ]);

  return (
    <main>
      <BookingConfirmation
        key={id}
        id={id}
        services={catalog.services.map(({ id, names }) => ({ id, names }))}
        workers={staff.workers.map(({ id, names }) => ({ id, names }))}
        timeZone={catalog.timeZone}
      />
    </main>
  );
}

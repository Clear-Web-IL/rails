"use client";

import { fill } from "@/frontend/i18n/config";
import { formatLocalTime } from "@/frontend/lib/format";
import { serviceLabel, workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { AvailabilityCalendar } from "../components/AvailabilityCalendar";
import { BookingForm } from "../components/BookingForm";
import { useBooking } from "../hooks/useBooking";
import { GuestVerifyForm } from "@/frontend/features/authentication/public";

export function BookingView() {
  const { t, language } = useLocale();
  const booking = useBooking();

  if (!booking.principal) {
    if (booking.loading) return <p className="muted">{t("loadingServices")}</p>;
    if (!booking.guestBookingEnabled) {
      return (
        <section className="card stack">
          <h1>{t("bookTitle")}</h1>
          <p className="muted">{t("signInToBook")}</p>
        </section>
      );
    }
    return (
      <section className="card stack">
        <h1>{t("bookTitle")}</h1>
        <p className="muted">{t("guestBookLead")}</p>
        <GuestVerifyForm purpose="guest" onVerified={() => undefined} />
        <p className="muted">{t("signInToBook")}</p>
      </section>
    );
  }
  if (booking.principal.role !== "customer") {
    return <p className="error">{t("customersOnlyBook")}</p>;
  }
  if (booking.loading) return <p className="muted">{t("loadingServices")}</p>;
  if (!booking.bookingEnabled) {
    return (
      <p className="error" data-testid="booking-disabled">
        {t("bookingDisabled")}
      </p>
    );
  }

  const emptyMessage =
    booking.date === booking.today
      ? fill(t("noFutureToday"), {
          service: serviceLabel(booking.selectedService, language, t("service")),
        })
      : fill(t("noAvailability"), {
          service: serviceLabel(booking.selectedService, language, t("service")),
        });

  return (
    <section className="stack">
      <h1>{t("bookTitle")}</h1>
      <p className="muted">{fill(t("bookLead"), { timeZone: booking.timeZone })}</p>
      <BookingForm
        services={booking.services}
        workers={booking.workers}
        serviceId={booking.serviceId}
        workerId={booking.workerId}
        date={booking.date}
        today={booking.today}
        onService={booking.setServiceId}
        onWorker={booking.setWorkerId}
        onDate={booking.setDate}
      />
      <AvailabilityCalendar
        slots={booking.slots}
        slot={booking.slot}
        slotsLoading={booking.slotsLoading}
        date={booking.date}
        emptyMessage={emptyMessage}
        pending={booking.pending}
        timeZone={booking.timeZone}
        onSelect={booking.setSlot}
        onConfirm={booking.confirm}
      />
      {booking.error ? (
        <p className="error" data-testid="booking-error">
          {booking.error}
        </p>
      ) : null}
      {booking.confirmed ? (
        <p className="ok" data-testid="booking-confirmed">
          {fill(t("bookedNotice"), {
            start: formatLocalTime(booking.confirmed.start, booking.timeZone, language),
            end: formatLocalTime(booking.confirmed.end, booking.timeZone, language),
            worker: workerLabel(booking.selectedWorker, language, t("unknownWorker")),
          })}
        </p>
      ) : null}
    </section>
  );
}

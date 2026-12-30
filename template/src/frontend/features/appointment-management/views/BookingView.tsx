"use client";

import { useState } from "react";
import { fill } from "@/frontend/i18n/config";
import { formatLocalTime } from "@/frontend/lib/format";
import { serviceLabel, workerLabel } from "@/frontend/lib/names";
import { Modal } from "@/frontend/components/ui";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { AvailabilityCalendar } from "../components/AvailabilityCalendar";
import { BookingForm } from "../components/BookingForm";
import { useBooking } from "../hooks/useBooking";
import { BookingAuthPanel } from "@/frontend/features/authentication/public";
import { ServiceProfile } from "@/frontend/features/service-management/public";
import { WorkerProfile } from "@/frontend/features/worker-management/public";

export function BookingView() {
  const { t, language } = useLocale();
  const booking = useBooking();
  const [verifyOpen, setVerifyOpen] = useState(true);

  if (!booking.principal) {
    if (booking.loading) return <p className="muted">{t("loadingServices")}</p>;
    if (!booking.guestBookingEnabled) {
      return (
        <section className="card stack">
          <h1>{t("bookTitle")}</h1>
          <BookingAuthPanel
            allowGuest={false}
            destination={(role) =>
              role === "customer" ? "/book" : role === "worker" ? "/schedule" : "/admin"
            }
            onAuthenticated={() => undefined}
          />
        </section>
      );
    }
  } else if (booking.principal.role !== "customer") {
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
  const guestNeedsVerify = !booking.principal;
  const selectedWorker = booking.workers.find(
    (worker) => worker.id === booking.workerId,
  );

  return (
    <section className="stack">
      <h1>{t("bookTitle")}</h1>
      <p className="muted">{fill(t("bookLead"), { timeZone: booking.timeZone })}</p>
      {guestNeedsVerify && !verifyOpen ? (
        <p>
          <button
            type="button"
            data-testid="guest-verify-open"
            onClick={() => setVerifyOpen(true)}
          >
            {t("verifyToBook")}
          </button>
        </p>
      ) : null}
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
      {booking.selectedService ? (
        <ServiceProfile service={booking.selectedService} />
      ) : null}
      {selectedWorker ? <WorkerProfile worker={selectedWorker} /> : null}
      <AvailabilityCalendar
        slots={booking.slots}
        slot={booking.slot}
        slotsLoading={booking.slotsLoading}
        date={booking.date}
        emptyMessage={emptyMessage}
        pending={booking.pending}
        timeZone={booking.timeZone}
        onSelect={booking.setSlot}
        onConfirm={() => {
          if (guestNeedsVerify) {
            setVerifyOpen(true);
            return;
          }
          void booking.confirm();
        }}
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
      {guestNeedsVerify ? (
        <Modal
          open={verifyOpen}
          title={t("bookTitle")}
          onClose={() => setVerifyOpen(false)}
          closeLabel={t("close")}
          testId="guest-verify-modal"
        >
          <BookingAuthPanel
            allowGuest
            destination={(role) =>
              role === "customer" ? "/book" : role === "worker" ? "/schedule" : "/admin"
            }
            onAuthenticated={() => setVerifyOpen(false)}
          />
        </Modal>
      ) : null}
    </section>
  );
}

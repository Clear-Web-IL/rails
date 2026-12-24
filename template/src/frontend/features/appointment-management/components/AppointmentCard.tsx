"use client";

import { changeStillOpen } from "@/frontend/lib/cutoff";
import { formatLocal } from "@/frontend/lib/format";
import { serviceLabel, workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";
import type { Appointment, Slot } from "../types/appointment";

export function AppointmentCard({
  appointment,
  services,
  workers,
  timeZone,
  today,
  now,
  movingId,
  moveDate,
  moveSlots,
  moveStart,
  pendingId,
  cancellationEnabled,
  rescheduleEnabled,
  changeCutoffMinutes,
  onCancel,
  onOpenMove,
  onMoveDate,
  onMoveStart,
  onMove,
}: {
  appointment: Appointment;
  services: Service[];
  workers: Worker[];
  timeZone: string;
  today: string;
  now: number;
  movingId: string | null;
  moveDate: string;
  moveSlots: Slot[];
  moveStart: string;
  pendingId: string | null;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  onCancel: (id: string) => void;
  onOpenMove: (appointment: Appointment) => void;
  onMoveDate: (appointment: Appointment, date: string) => void;
  onMoveStart: (start: string) => void;
  onMove: (appointment: Appointment) => void;
}) {
  const { t, language } = useLocale();
  const serviceName = serviceLabel(
    services.find((service) => service.id === appointment.serviceId),
    language,
    appointment.serviceId,
  );
  const workerName = workerLabel(
    workers.find((worker) => worker.id === appointment.workerId),
    language,
    t("unknownWorker"),
  );
  const open = changeStillOpen(appointment.start, changeCutoffMinutes, now);

  return (
    <article
      className="card stack"
      data-testid={"appointment-" + appointment.id}
    >
      <strong>
        {serviceName} {t("with")} {workerName}
      </strong>
      <span data-testid={"appointment-time-" + appointment.id}>
        {formatLocal(appointment.start, timeZone, language)}
      </span>
      <span data-testid={"appointment-status-" + appointment.id}>
        {appointment.status === "booked" ? t("booked") : t("cancelled")}
      </span>
      {appointment.status === "booked" ? (
        open ? (
          <div className="row">
            {cancellationEnabled ? (
              <button
                type="button"
                data-testid={"cancel-" + appointment.id}
                disabled={pendingId === appointment.id}
                onClick={() => onCancel(appointment.id)}
              >
                {t("cancel")}
              </button>
            ) : null}
            {rescheduleEnabled ? (
              <button
                className="secondary"
                type="button"
                data-testid={"reschedule-" + appointment.id}
                disabled={pendingId === appointment.id}
                onClick={() => onOpenMove(appointment)}
              >
                {t("reschedule")}
              </button>
            ) : null}
          </div>
        ) : (
          <p className="muted" data-testid={"change-closed-" + appointment.id}>
            {t("changeClosed")}
          </p>
        )
      ) : null}
      {movingId === appointment.id && appointment.status === "booked" && open ? (
        <div className="stack">
          <label>
            {t("newDate")}
            <input
              type="date"
              data-testid="reschedule-date"
              min={today}
              value={moveDate}
              onChange={(event) => onMoveDate(appointment, event.target.value)}
            />
          </label>
          <div className="slots">
            {moveSlots.map((slot) => (
              <button
                key={slot.start}
                type="button"
                className="secondary"
                data-testid={"reschedule-slot-" + slot.start}
                aria-pressed={moveStart === slot.start}
                onClick={() => onMoveStart(slot.start)}
              >
                {formatLocal(slot.start, timeZone, language)}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="confirm-reschedule"
            disabled={!moveStart || pendingId === appointment.id}
            onClick={() => onMove(appointment)}
          >
            {t("confirmNewTime")}
          </button>
        </div>
      ) : null}
    </article>
  );
}

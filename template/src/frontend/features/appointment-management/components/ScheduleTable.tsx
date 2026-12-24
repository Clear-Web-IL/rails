"use client";

import { changeStillOpen } from "@/frontend/lib/cutoff";
import { formatLocal } from "@/frontend/lib/format";
import { displayName, serviceLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Service } from "@/frontend/features/service-management/public";
import type { Appointment } from "../types/appointment";

export function ScheduleTable({
  appointments,
  services,
  timeZone,
  now,
  pending,
  cancellationEnabled,
  rescheduleEnabled,
  changeCutoffMinutes,
  onCancel,
  onMove,
}: {
  appointments: Appointment[];
  services: Service[];
  timeZone: string;
  now: number;
  pending: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  onCancel: (id: string) => void;
  onMove: (appointment: Appointment) => void;
}) {
  const { t, language } = useLocale();
  const serviceName = (id: string) =>
    serviceLabel(
      services.find((service) => service.id === id),
      language,
      id,
    );

  return (
    <table data-testid="staff-schedule">
      <thead>
        <tr>
          <th>{t("localTime")}</th>
          <th>{t("service")}</th>
          <th>{t("status")}</th>
          <th>{t("owner")}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {appointments.map((appointment) => (
          <tr key={appointment.id} data-testid={"schedule-row-" + appointment.id}>
            <td data-testid={"schedule-time-" + appointment.id}>
              {formatLocal(appointment.start, timeZone, language)}
            </td>
            <td data-testid={"schedule-service-" + appointment.id}>
              {serviceName(appointment.serviceId)}
            </td>
            <td>
              {appointment.status === "booked" ? t("booked") : t("cancelled")}
            </td>
            <td>
              {appointment.ownerId
                ? displayName(appointment.ownerName, t("unknownCustomer"))
                : t("staffManaged")}
            </td>
            <td>
              {appointment.status === "booked" ? (
                changeStillOpen(appointment.start, changeCutoffMinutes, now) ? (
                  <div className="row">
                    {cancellationEnabled ? (
                      <button
                        type="button"
                        data-testid={"staff-cancel-" + appointment.id}
                        disabled={pending}
                        onClick={() => onCancel(appointment.id)}
                      >
                        {t("cancel")}
                      </button>
                    ) : null}
                    {rescheduleEnabled ? (
                      <button
                        className="secondary"
                        type="button"
                        data-testid={"staff-move-" + appointment.id}
                        disabled={pending}
                        onClick={() => onMove(appointment)}
                      >
                        {t("move")}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <p
                    className="muted"
                    data-testid={"staff-change-closed-" + appointment.id}
                  >
                    {t("changeClosed")}
                  </p>
                )
              ) : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

"use client";

import { serviceLabel, workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";

export function BookingForm({
  services,
  workers,
  serviceId,
  workerId,
  date,
  today,
  onService,
  onWorker,
  onDate,
}: {
  services: Service[];
  workers: Worker[];
  serviceId: string;
  workerId: string;
  date: string;
  today: string;
  onService: (id: string) => void;
  onWorker: (id: string) => void;
  onDate: (date: string) => void;
}) {
  const { t, language } = useLocale();
  return (
    <div className="card row">
      <label>
        {t("service")}
        <select
          data-testid="service-select"
          value={serviceId}
          onChange={(event) => onService(event.target.value)}
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {serviceLabel(service, language, t("service"))} (
              {service.durationMinutes} {t("minutes")})
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("worker")}
        <select
          data-testid="worker-select"
          value={workerId}
          onChange={(event) => onWorker(event.target.value)}
        >
          {workers.map((worker) => (
            <option key={worker.id} value={worker.id}>
              {workerLabel(worker, language, t("unknownWorker"))}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("date")}
        <input
          data-testid="date-input"
          type="date"
          min={today}
          value={date}
          onChange={(event) => onDate(event.target.value)}
        />
      </label>
    </div>
  );
}

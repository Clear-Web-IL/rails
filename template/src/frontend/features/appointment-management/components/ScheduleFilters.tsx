"use client";

import { workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Worker } from "@/frontend/features/worker-management/public";

export function ScheduleFilters({
  workers,
  workerId,
  date,
  onWorker,
  onDate,
}: {
  workers: Worker[];
  workerId: string;
  date: string;
  onWorker: (id: string) => void;
  onDate: (date: string) => void;
}) {
  const { t, language } = useLocale();
  return (
    <div className="card row">
      <label>
        {t("worker")}
        <select
          data-testid="schedule-worker"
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
          data-testid="schedule-date"
          type="date"
          value={date}
          onChange={(event) => onDate(event.target.value)}
        />
      </label>
    </div>
  );
}

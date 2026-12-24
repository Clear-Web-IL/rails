"use client";

import { FormEvent } from "react";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { minutesToTime, timeToMinutes, weekdayName } from "@/frontend/lib/format";
import { workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { updateWorker, updateWorkerHours } from "../api/workers.api";
import type { Hours, Worker } from "../types/worker";

export function WorkerAdminSection({
  workers,
  onSaved,
  onError,
}: {
  workers: Worker[];
  onSaved: (kind: "worker" | "hours") => void;
  onError: (message: string) => void;
}) {
  const { t, language } = useLocale();

  const saveWorker = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await updateWorker(id, {
        names: {
          en: String(form.get("name") ?? ""),
          he: String(form.get("nameHe") ?? ""),
        },
      });
      onSaved("worker");
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("workerSaveFailed"),
      );
    }
  };

  const saveHours = async (event: FormEvent<HTMLFormElement>, worker: Worker) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const hours: Hours[] = [];
    for (const weekday of [1, 2, 3, 4, 5, 6, 7]) {
      const start = String(form.get("start-" + weekday) ?? "");
      const end = String(form.get("end-" + weekday) ?? "");
      if (!start || !end) continue;
      hours.push({
        weekday,
        startMinute: timeToMinutes(start),
        endMinute: timeToMinutes(end),
      });
    }
    try {
      await updateWorkerHours(worker.id, hours);
      onSaved("hours");
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught.message, t)
          : t("hoursSaveFailed"),
      );
    }
  };

  return (
    <>
      {workers.map((worker) => (
        <form
          className="card stack"
          key={"names-" + worker.id}
          data-testid={"worker-form-" + worker.id}
          onSubmit={(event) => saveWorker(event, worker.id)}
        >
          <h2>{workerLabel(worker, language, t("worker"))}</h2>
          <label>
            {t("nameEn")}
            <input
              name="name"
              data-testid={"worker-name-" + worker.id}
              defaultValue={worker.names?.en ?? worker.name}
            />
          </label>
          <label>
            {t("nameHe")}
            <input
              name="nameHe"
              data-testid={"worker-name-he-" + worker.id}
              defaultValue={worker.names?.he ?? ""}
              dir="auto"
            />
          </label>
          <button data-testid={"save-worker-" + worker.id} type="submit">
            {t("saveWorker")}
          </button>
        </form>
      ))}
      {workers.map((worker) => (
        <form
          className="card stack"
          key={worker.id}
          data-testid={"hours-form-" + worker.id}
          onSubmit={(event) => saveHours(event, worker)}
        >
          <h2>
            {workerLabel(worker, language, t("worker"))} {t("hoursSuffix")}
          </h2>
          {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
            const current = worker.hours.find((item) => item.weekday === weekday);
            return (
              <div className="row" key={weekday}>
                <span>{weekdayName(weekday, language)}</span>
                <label>
                  {t("start")}
                  <input
                    type="time"
                    name={"start-" + weekday}
                    data-testid={worker.id + "-start-" + weekday}
                    defaultValue={
                      current ? minutesToTime(current.startMinute) : ""
                    }
                  />
                </label>
                <label>
                  {t("end")}
                  <input
                    type="time"
                    name={"end-" + weekday}
                    data-testid={worker.id + "-end-" + weekday}
                    defaultValue={current ? minutesToTime(current.endMinute) : ""}
                  />
                </label>
              </div>
            );
          })}
          <button data-testid={"save-hours-" + worker.id} type="submit">
            {t("saveHours")}
          </button>
        </form>
      ))}
    </>
  );
}

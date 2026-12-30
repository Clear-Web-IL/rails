"use client";

import { FormEvent, useState } from "react";
import { Modal, Tabs } from "@/frontend/components/ui";
import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { minutesToTime, timeToMinutes, weekdayName } from "@/frontend/lib/format";
import { workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import {
  createWorker,
  deleteWorker,
  updateWorker,
  updateWorkerHours,
} from "../api/workers.api";
import { WorkerProfileFields } from "../components/WorkerProfileFields";
import type { Hours, Worker } from "../types/worker";

export function WorkerAdminSection({
  workers,
  onSaved,
  onError,
}: {
  workers: Worker[];
  onSaved: (kind: "worker" | "hours" | "created" | "removed") => void;
  onError: (message: string) => void;
}) {
  const { t, language } = useLocale();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Worker | null>(null);
  const [selected, setSelected] = useState(workers[0]?.id ?? "");

  const saveWorker = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await updateWorker(id, {
        names: {
          en: String(form.get("name") ?? ""),
          he: String(form.get("nameHe") ?? ""),
        },
        phone: String(form.get("phone") ?? ""),
        image: String(form.get("image") ?? ""),
        bio: String(form.get("bio") ?? ""),
      });
      onSaved("worker");
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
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
          ? localizeApiError(caught, t)
          : t("hoursSaveFailed"),
      );
    }
  };

  const addWorker = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const created = await createWorker({
        names: {
          en: String(form.get("name") ?? ""),
          he: String(form.get("nameHe") ?? ""),
        },
        phone: String(form.get("phone") ?? ""),
        image: String(form.get("image") ?? ""),
        bio: String(form.get("bio") ?? ""),
      });
      setAdding(false);
      setSelected(created.id);
      onSaved("created");
    } catch (caught) {
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("workerSaveFailed"),
      );
    }
  };

  const removeWorker = async () => {
    if (!removing) return;
    try {
      await deleteWorker(removing.id);
      const remaining = workers.filter((worker) => worker.id !== removing.id);
      setSelected(remaining[0]?.id ?? "");
      setRemoving(null);
      onSaved("removed");
    } catch (caught) {
      setRemoving(null);
      onError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("workerRemoveFailed"),
      );
    }
  };

  return (
    <>
      <Tabs
        label={t("workers")}
        tab={selected}
        onChange={setSelected}
        action={
          <button
            type="button"
            className="icon-button"
            data-testid="add-worker"
            aria-label={t("addWorker")}
            onClick={() => setAdding(true)}
          >
            +
          </button>
        }
        tabs={workers.map((worker) => ({
          id: worker.id,
          label: workerLabel(worker, language, t("worker")),
          panel: (
            <div className="stack">
              <form
                className="card stack"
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
                <WorkerProfileFields
                  worker={worker}
                  idPrefix={"worker-" + worker.id}
                  onImageError={onError}
                />
                <button data-testid={"save-worker-" + worker.id} type="submit">
                  {t("saveWorker")}
                </button>
                <button
                  type="button"
                  data-testid={"remove-worker-" + worker.id}
                  onClick={() => setRemoving(worker)}
                >
                  {t("removeWorker")}
                </button>
              </form>
              <form
                className="card stack"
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
                          defaultValue={
                            current ? minutesToTime(current.endMinute) : ""
                          }
                        />
                      </label>
                    </div>
                  );
                })}
                <button data-testid={"save-hours-" + worker.id} type="submit">
                  {t("saveHours")}
                </button>
              </form>
            </div>
          ),
        }))}
      />
      <Modal
        open={adding}
        title={t("addWorkerTitle")}
        closeLabel={t("close")}
        onClose={() => setAdding(false)}
        testId="add-worker-modal"
      >
        <form className="stack" onSubmit={addWorker}>
          <label>
            {t("nameEn")}
            <input name="name" data-testid="new-worker-name" required />
          </label>
          <label>
            {t("nameHe")}
            <input name="nameHe" data-testid="new-worker-name-he" dir="auto" />
          </label>
          <WorkerProfileFields idPrefix="new-worker" onImageError={onError} />
          <button data-testid="create-worker" type="submit">
            {t("addWorker")}
          </button>
        </form>
      </Modal>
      <Modal
        open={removing !== null}
        title={t("removeWorker")}
        closeLabel={t("close")}
        onClose={() => setRemoving(null)}
        testId="remove-worker-modal"
      >
        <div className="stack">
          <p>{t("confirmRemoveWorker")}</p>
          <button data-testid="confirm-remove-worker" type="button" onClick={removeWorker}>
            {t("removeWorker")}
          </button>
        </div>
      </Modal>
    </>
  );
}

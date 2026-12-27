"use client";

import { workerLabel } from "@/frontend/lib/names";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Worker } from "../types/worker";

export function WorkerProfile({ worker }: { worker: Worker }) {
  const { t, language } = useLocale();
  const phone = worker.phone?.trim() ?? "";
  const image = worker.image?.trim() ?? "";
  const bio = worker.bio?.trim() ?? "";
  if (!phone && !image && !bio) return null;
  const name = workerLabel(worker, language, t("worker"));
  return (
    <article className="card worker-profile" data-testid={"worker-profile-" + worker.id}>
      {image ? (
        <img
          className="worker-profile-image"
          data-testid={"worker-image-preview-" + worker.id}
          src={image}
          alt={name}
        />
      ) : null}
      <div className="stack">
        <h2>{name}</h2>
        {phone ? (
          <p>
            {t("phone")}: <span className="ltr-isolate">{phone}</span>
          </p>
        ) : null}
        {bio ? <p dir="auto">{bio}</p> : null}
      </div>
    </article>
  );
}

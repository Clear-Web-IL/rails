"use client";

import { ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { updateSettings } from "../api/appointments.api";
import type { CapabilitySettings } from "../types/appointment";

export function CapabilitySettingsSection({
  settings,
  onSaved,
  onError,
}: {
  settings: CapabilitySettings;
  onSaved: (next: CapabilitySettings) => void;
  onError: (message: string) => void;
}) {
  const { t } = useLocale();
  return (
    <form
      className="card stack"
      data-testid="capability-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        try {
          const next = await updateSettings({
            bookingEnabled: form.get("bookingEnabled") === "on",
            cancellationEnabled: form.get("cancellationEnabled") === "on",
            rescheduleEnabled: form.get("rescheduleEnabled") === "on",
            changeCutoffMinutes: Number(form.get("changeCutoffMinutes")),
            workerMode: String(form.get("workerMode")) as "single" | "multiple",
            guestBookingEnabled: form.get("guestBookingEnabled") === "on",
            guestRetentionDays: Number(form.get("guestRetentionDays")),
          });
          onSaved(next);
        } catch (caught) {
          onError(
            caught instanceof ApiError
              ? localizeApiError(caught.message, t)
              : t("capabilitiesSaveFailed"),
          );
        }
      }}
    >
      <h2>{t("capabilities")}</h2>
      <label>
        <input
          type="checkbox"
          name="bookingEnabled"
          data-testid="setting-booking"
          defaultChecked={settings.bookingEnabled}
        />
        {t("bookingEnabled")}
      </label>
      <label>
        <input
          type="checkbox"
          name="cancellationEnabled"
          data-testid="setting-cancellation"
          defaultChecked={settings.cancellationEnabled}
        />
        {t("cancellationEnabled")}
      </label>
      <label>
        <input
          type="checkbox"
          name="rescheduleEnabled"
          data-testid="setting-reschedule"
          defaultChecked={settings.rescheduleEnabled}
        />
        {t("rescheduleEnabled")}
      </label>
      <label>
        {t("cutoffMinutes")}
        <input
          type="number"
          min={0}
          name="changeCutoffMinutes"
          data-testid="setting-cutoff"
          defaultValue={settings.changeCutoffMinutes}
        />
      </label>
      <label>
        {t("workerMode")}
        <select
          name="workerMode"
          data-testid="setting-worker-mode"
          defaultValue={settings.workerMode}
        >
          <option value="multiple">{t("multipleWorkers")}</option>
          <option value="single">{t("singleWorker")}</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          name="guestBookingEnabled"
          data-testid="setting-guest-booking"
          defaultChecked={settings.guestBookingEnabled}
        />
        {t("guestBookingEnabled")}
      </label>
      <label>
        {t("guestRetentionDays")}
        <input
          type="number"
          min={1}
          name="guestRetentionDays"
          data-testid="setting-guest-retention"
          defaultValue={settings.guestRetentionDays}
        />
      </label>
      <button data-testid="save-capabilities" type="submit">
        {t("saveCapabilities")}
      </button>
    </form>
  );
}

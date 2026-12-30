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
              ? localizeApiError(caught, t)
              : t("capabilitiesSaveFailed"),
          );
        }
      }}
    >
      <h2>{t("capabilities")}</h2>
      <table className="settings-table" data-testid="capability-table">
        <thead>
          <tr>
            <th>{t("capabilitySetting")}</th>
            <th>{t("capabilityValue")}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              <label htmlFor="setting-booking">{t("bookingEnabled")}</label>
            </th>
            <td>
              <input
                id="setting-booking"
                type="checkbox"
                name="bookingEnabled"
                data-testid="setting-booking"
                defaultChecked={settings.bookingEnabled}
              />
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-cancellation">{t("cancellationEnabled")}</label>
            </th>
            <td>
              <input
                id="setting-cancellation"
                type="checkbox"
                name="cancellationEnabled"
                data-testid="setting-cancellation"
                defaultChecked={settings.cancellationEnabled}
              />
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-reschedule">{t("rescheduleEnabled")}</label>
            </th>
            <td>
              <input
                id="setting-reschedule"
                type="checkbox"
                name="rescheduleEnabled"
                data-testid="setting-reschedule"
                defaultChecked={settings.rescheduleEnabled}
              />
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-cutoff">{t("cutoffMinutes")}</label>
            </th>
            <td>
              <input
                id="setting-cutoff"
                type="number"
                min={0}
                name="changeCutoffMinutes"
                data-testid="setting-cutoff"
                defaultValue={settings.changeCutoffMinutes}
              />
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-worker-mode">{t("workerMode")}</label>
            </th>
            <td>
              <select
                id="setting-worker-mode"
                name="workerMode"
                data-testid="setting-worker-mode"
                defaultValue={settings.workerMode}
              >
                <option value="multiple">{t("multipleWorkers")}</option>
                <option value="single">{t("singleWorker")}</option>
              </select>
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-guest-booking">{t("guestBookingEnabled")}</label>
            </th>
            <td>
              <input
                id="setting-guest-booking"
                type="checkbox"
                name="guestBookingEnabled"
                data-testid="setting-guest-booking"
                defaultChecked={settings.guestBookingEnabled}
              />
            </td>
          </tr>
          <tr>
            <th scope="row">
              <label htmlFor="setting-guest-retention">{t("guestRetentionDays")}</label>
            </th>
            <td>
              <input
                id="setting-guest-retention"
                type="number"
                min={1}
                name="guestRetentionDays"
                data-testid="setting-guest-retention"
                defaultValue={settings.guestRetentionDays}
              />
            </td>
          </tr>
        </tbody>
      </table>
      <button data-testid="save-capabilities" type="submit">
        {t("saveCapabilities")}
      </button>
    </form>
  );
}

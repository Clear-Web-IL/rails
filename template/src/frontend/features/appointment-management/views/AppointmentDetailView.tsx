"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ApiError } from "@/frontend/lib/api";
import { changeStillOpen } from "@/frontend/lib/cutoff";
import { localizeApiError } from "@/frontend/lib/errors";
import { formatLocal } from "@/frontend/lib/format";
import { useNow } from "@/frontend/hooks/useNow";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { ConfirmDialog } from "@/frontend/components/feedback/ConfirmDialog";
import {
  cancelAppointment,
  fetchAppointment,
  fetchSettings,
  moveAppointment,
} from "../api/appointments.api";
import type { Appointment } from "../types/appointment";

export function AppointmentDetailView() {
  const { principal, timeZone } = useSession();
  const { t, language } = useLocale();
  const params = useParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const now = useNow();

  useEffect(() => {
    if (!principal) return;
    let cancelled = false;
    (async () => {
      try {
        const [next, settings] = await Promise.all([
          fetchAppointment(params.id),
          fetchSettings(),
        ]);
        if (!cancelled) {
          setAppointment(next);
          setChangeCutoffMinutes(settings.changeCutoffMinutes);
        }
      } catch (caught) {
        if (!cancelled) {
          setAppointment(null);
          setError(
            caught instanceof ApiError && caught.status === 404
              ? t("appointmentNotFound")
              : caught instanceof ApiError
                ? localizeApiError(caught, t)
                : t("appointmentFailed"),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, principal, t]);

  const mutate = async (kind: "cancel" | "move") => {
    if (!appointment || pending) return;
    setPending(true);
    setError("");
    try {
      const next =
        kind === "cancel"
          ? await cancelAppointment(appointment.id)
          : await moveAppointment(appointment.id, appointment.start);
      setAppointment(next);
      try {
        const refreshed = await fetchAppointment(appointment.id);
        setAppointment(refreshed);
      } catch {
        setError(t("refreshFailed"));
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("changeRejected"),
      );
    } finally {
      setConfirmOpen(false);
      setPending(false);
    }
  };

  if (!principal) return <p className="muted">{t("signInToAppointment")}</p>;
  if (loading) return <p className="muted">{t("loadingAppointment")}</p>;

  return (
    <section className="card stack">
      <h1>{t("appointmentTitle")}</h1>
      {error ? (
        <p className="error" data-testid="appointment-detail-error">
          {error}
        </p>
      ) : null}
      {appointment ? (
        <>
          <p data-testid="appointment-detail-time">
            {formatLocal(appointment.start, timeZone, language)}
          </p>
          <p>{appointment.status === "booked" ? t("booked") : t("cancelled")}</p>
          {appointment.status === "booked" &&
          !changeStillOpen(appointment.start, changeCutoffMinutes, now) ? (
            <p className="muted" data-testid="detail-change-closed">
              {t("changeClosed")}
            </p>
          ) : (
            <div className="row">
              <button
                type="button"
                data-testid="detail-cancel"
                disabled={pending}
                onClick={() => setConfirmOpen(true)}
              >
                {t("cancel")}
              </button>
              <button
                className="secondary"
                type="button"
                data-testid="detail-move"
                disabled={pending}
                onClick={() => mutate("move")}
              >
                {t("keepCurrentTime")}
              </button>
            </div>
          )}
        </>
      ) : null}
      <ConfirmDialog
        open={confirmOpen}
        message={t("confirmCancel")}
        confirmLabel={t("cancel")}
        cancelLabel={t("keepCurrentTime")}
        onConfirm={() => mutate("cancel")}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}

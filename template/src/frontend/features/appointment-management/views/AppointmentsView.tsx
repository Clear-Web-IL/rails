"use client";

import { fill } from "@/frontend/i18n/config";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { ConfirmDialog } from "@/frontend/components/feedback/ConfirmDialog";
import { AppointmentCard } from "../components/AppointmentCard";
import { useAppointments } from "../hooks/useAppointments";
import {
  GuestVerifyForm,
  transferGuestAppointments,
} from "@/frontend/features/authentication/public";

export function AppointmentsView() {
  const { t } = useLocale();
  const state = useAppointments();

  if (!state.principal) return <p className="muted">{t("signInToAppointments")}</p>;
  if (state.principal.role !== "customer") {
    return <p className="error">{t("customersOnlyAppointments")}</p>;
  }

  return (
    <section className="stack">
      <h1>{t("appointmentsTitle")}</h1>
      <p className="muted">{fill(t("appointmentsLead"), { timeZone: state.timeZone })}</p>
      {state.loading ? <p className="muted">{t("loadingAppointments")}</p> : null}
      {state.error ? (
        <p className="error" data-testid="appointments-error">
          {state.error}
        </p>
      ) : null}
      {state.notice ? (
        <p className="ok" data-testid="appointments-notice">
          {state.notice}
        </p>
      ) : null}
      {!state.loading && state.appointments.length === 0 ? (
        <p className="muted">{t("noAppointments")}</p>
      ) : null}
      {state.principal.guest ? null : (
        <section className="card stack">
          <h2>{t("transferGuestTitle")}</h2>
          <p className="muted">{t("transferGuestLead")}</p>
          <GuestVerifyForm
            purpose="transfer"
            onVerified={async (result) => {
              if (result.verificationToken) {
                await transferGuestAppointments(result.verificationToken);
                await state.reload();
              }
            }}
          />
        </section>
      )}
      <div className="stack">
        {state.appointments.map((appointment) => (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            services={state.services}
            workers={state.workers}
            timeZone={state.timeZone}
            today={state.today}
            now={state.now}
            movingId={state.movingId}
            moveDate={state.moveDate}
            moveSlots={state.moveSlots}
            moveStart={state.moveStart}
            pendingId={state.pendingId}
            cancellationEnabled={state.cancellationEnabled}
            rescheduleEnabled={state.rescheduleEnabled}
            changeCutoffMinutes={state.changeCutoffMinutes}
            onCancel={state.setConfirmId}
            onOpenMove={state.openMove}
            onMoveDate={state.loadMoveSlots}
            onMoveStart={state.setMoveStart}
            onMove={state.move}
          />
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(state.confirmId)}
        message={t("confirmCancel")}
        confirmLabel={t("cancel")}
        cancelLabel={t("keepCurrentTime")}
        onConfirm={() => {
          if (state.confirmId) void state.cancel(state.confirmId);
        }}
        onCancel={() => state.setConfirmId(null)}
      />
    </section>
  );
}

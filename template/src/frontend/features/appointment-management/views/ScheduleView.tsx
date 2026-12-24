"use client";

import { fill } from "@/frontend/i18n/config";
import { changeStillOpen } from "@/frontend/lib/cutoff";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { ConfirmDialog } from "@/frontend/components/feedback/ConfirmDialog";
import { MovePanel } from "../components/MovePanel";
import { ScheduleFilters } from "../components/ScheduleFilters";
import { ScheduleTable } from "../components/ScheduleTable";
import { useSchedule } from "../hooks/useSchedule";

export function ScheduleView() {
  const { t } = useLocale();
  const state = useSchedule();

  if (!state.principal) return <p className="muted">{t("signInToSchedule")}</p>;
  if (state.principal.role === "customer") {
    return (
      <p className="error" data-testid="schedule-denied">
        {t("scheduleDenied")}
      </p>
    );
  }

  return (
    <section className="stack">
      <h1>{t("scheduleTitle")}</h1>
      <p className="muted">{fill(t("scheduleLead"), { timeZone: state.timeZone })}</p>
      <ScheduleFilters
        workers={state.visibleWorkers}
        workerId={state.workerId}
        date={state.date}
        onWorker={state.setWorkerId}
        onDate={state.setDate}
      />
      {state.loading ? <p className="muted">{t("loadingSchedule")}</p> : null}
      {state.error ? (
        <p className="error" data-testid="schedule-error">
          {state.error}
        </p>
      ) : null}
      {state.notice ? (
        <p className="ok" data-testid="schedule-notice">
          {state.notice}
        </p>
      ) : null}
      <ScheduleTable
        appointments={state.appointments}
        services={state.services}
        timeZone={state.timeZone}
        now={state.now}
        pending={state.pending}
        cancellationEnabled={state.cancellationEnabled}
        rescheduleEnabled={state.rescheduleEnabled}
        changeCutoffMinutes={state.changeCutoffMinutes}
        onCancel={state.setConfirmId}
        onMove={state.openMove}
      />
      {!state.loading && state.appointments.length === 0 ? (
        <p className="muted">{t("noSchedule")}</p>
      ) : null}
      {state.moving &&
      state.moving.workerId === state.workerId &&
      state.moving.status === "booked" &&
      changeStillOpen(
        state.moving.start,
        state.changeCutoffMinutes,
        state.now,
      ) ? (
        <MovePanel
          today={state.today}
          moveDate={state.moveDate}
          slots={state.slots}
          moveStart={state.moveStart}
          pending={state.pending}
          timeZone={state.timeZone}
          onDate={(date) => state.moving && state.loadMoveSlots(state.moving, date)}
          onSelect={state.setMoveStart}
          onConfirm={state.move}
        />
      ) : null}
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

"use client";

import { formatLocalTime } from "@/frontend/lib/format";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Slot } from "../types/appointment";

export function AvailabilityCalendar({
  slots,
  slot,
  slotsLoading,
  date,
  emptyMessage,
  pending,
  timeZone,
  onSelect,
  onConfirm,
}: {
  slots: Slot[];
  slot: string;
  slotsLoading: boolean;
  date: string;
  emptyMessage: string;
  pending: boolean;
  timeZone: string;
  onSelect: (start: string) => void;
  onConfirm: () => void;
}) {
  const { t, language } = useLocale();
  return (
    <div className="card stack">
      <h2>{t("availableTimes")}</h2>
      {slotsLoading ? <p className="muted">{t("loadingTimes")}</p> : null}
      {date && !slotsLoading && slots.length === 0 ? (
        <p data-testid="no-availability" className="muted">
          {emptyMessage}
        </p>
      ) : null}
      <div className="slots">
        {slots.map((item) => (
          <button
            key={item.start}
            type="button"
            className="secondary"
            data-testid={"slot-" + item.start}
            aria-pressed={slot === item.start}
            onClick={() => onSelect(item.start)}
          >
            {formatLocalTime(item.start, timeZone, language)}
          </button>
        ))}
      </div>
      <button
        data-testid="confirm-booking"
        disabled={!slot || pending}
        type="button"
        onClick={onConfirm}
      >
        {pending ? t("bookingPending") : t("confirmAppointment")}
      </button>
    </div>
  );
}

"use client";

import { formatLocal } from "@/frontend/lib/format";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import type { Slot } from "../types/appointment";

export function MovePanel({
  today,
  moveDate,
  slots,
  moveStart,
  pending,
  timeZone,
  onDate,
  onSelect,
  onConfirm,
}: {
  today: string;
  moveDate: string;
  slots: Slot[];
  moveStart: string;
  pending: boolean;
  timeZone: string;
  onDate: (date: string) => void;
  onSelect: (start: string) => void;
  onConfirm: () => void;
}) {
  const { t, language } = useLocale();
  return (
    <div className="card stack" data-testid="staff-move-panel">
      <h2>{t("moveAppointment")}</h2>
      <label>
        {t("newDate")}
        <input
          type="date"
          data-testid="staff-move-date"
          min={today}
          value={moveDate}
          onChange={(event) => onDate(event.target.value)}
        />
      </label>
      <div className="slots">
        {slots.map((slot) => (
          <button
            key={slot.start}
            type="button"
            className="secondary"
            data-testid={"staff-slot-" + slot.start}
            aria-pressed={moveStart === slot.start}
            onClick={() => onSelect(slot.start)}
          >
            {formatLocal(slot.start, timeZone, language)}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="staff-confirm-move"
        disabled={!moveStart || pending}
        onClick={onConfirm}
      >
        {t("confirmMove")}
      </button>
    </div>
  );
}

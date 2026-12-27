"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/frontend/lib/api";
import { changeStillOpen } from "@/frontend/lib/cutoff";
import { localizeApiError } from "@/frontend/lib/errors";
import { dateInZone, todayInZone } from "@/frontend/lib/format";
import { useNow } from "@/frontend/hooks/useNow";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { fetchServices } from "@/frontend/features/service-management/public";
import { fetchWorkers } from "@/frontend/features/worker-management/public";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";
import {
  cancelAppointment,
  fetchAppointments,
  fetchAvailability,
  fetchSettings,
  moveAppointment,
} from "../api/appointments.api";
import type { Appointment, Slot } from "../types/appointment";

export function useAppointments() {
  const { principal, timeZone } = useSession();
  const { t } = useLocale();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [movingId, setMovingId] = useState<string | null>(null);
  const [moveDate, setMoveDate] = useState(() => todayInZone(timeZone));
  const [moveSlots, setMoveSlots] = useState<Slot[]>([]);
  const [moveStart, setMoveStart] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const moveRequest = useRef(0);
  const today = todayInZone(timeZone);
  const now = useNow();

  const clearMove = () => {
    moveRequest.current += 1;
    setMovingId(null);
    setMoveSlots([]);
    setMoveStart("");
  };

  const load = async (keepLocal = false) => {
    setLoading(true);
    if (!keepLocal) setError("");
    try {
      const [mine, catalog, staff, settings] = await Promise.all([
        fetchAppointments(),
        fetchServices(),
        fetchWorkers(),
        fetchSettings(),
      ]);
      setAppointments(mine.appointments);
      setServices(catalog.services);
      setWorkers(staff.workers);
      setCancellationEnabled(settings.cancellationEnabled);
      setRescheduleEnabled(settings.rescheduleEnabled);
      setChangeCutoffMinutes(settings.changeCutoffMinutes);
      setMovingId((current) => {
        if (!current) return current;
        const appointment = mine.appointments.find((item) => item.id === current);
        if (!appointment || appointment.status !== "booked") {
          moveRequest.current += 1;
          setMoveSlots([]);
          setMoveStart("");
          return null;
        }
          return current;
        });
      return true;
    } catch (caught) {
      if (!keepLocal) {
        setError(
          caught instanceof ApiError
            ? localizeApiError(caught, t)
            : t("appointmentsFailed"),
        );
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (principal?.role === "customer") void load();
    else clearMove();
  }, [principal]);

  useEffect(() => {
    if (!movingId) return;
    const current = appointments.find((item) => item.id === movingId);
    if (current && !changeStillOpen(current.start, changeCutoffMinutes, now)) {
      clearMove();
    }
  }, [appointments, changeCutoffMinutes, movingId, now]);

  const cancel = async (id: string) => {
    if (pendingId) return;
    setPendingId(id);
    setNotice("");
    setError("");
    try {
      await cancelAppointment(id);
      if (movingId === id) clearMove();
      setAppointments((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item,
        ),
      );
      setNotice(t("cancelledNotice"));
      if (!(await load(true))) setError(t("refreshFailed"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("cancelFailed"),
      );
    } finally {
      setPendingId(null);
      setConfirmId(null);
    }
  };

  const loadMoveSlots = async (appointment: Appointment, date: string) => {
    const requestId = ++moveRequest.current;
    setMoveDate(date);
    setMoveStart("");
    if (!date) {
      setMoveSlots([]);
      return;
    }
    const result = await fetchAvailability({
      serviceId: appointment.serviceId,
      workerId: appointment.workerId,
      date,
      excludeAppointmentId: appointment.id,
    });
    if (requestId !== moveRequest.current) return;
    setMoveSlots(result.slots);
  };

  const openMove = async (appointment: Appointment) => {
    if (
      appointment.status !== "booked" ||
      pendingId ||
      !changeStillOpen(appointment.start, changeCutoffMinutes, now)
    ) {
      return;
    }
    setMovingId(appointment.id);
    setError("");
    const date = dateInZone(appointment.start, timeZone);
    const minDate = date < today ? today : date;
    try {
      await loadMoveSlots(appointment, minDate);
    } catch (caught) {
      if (movingId === appointment.id || movingId === null) {
        setMoveSlots([]);
        setError(
          caught instanceof ApiError
            ? localizeApiError(caught, t)
            : t("timesFailed"),
        );
      }
    }
  };

  const move = async (appointment: Appointment) => {
    if (!moveStart || pendingId || appointment.status !== "booked") return;
    setPendingId(appointment.id);
    setError("");
    setNotice("");
    try {
      const moved = await moveAppointment(appointment.id, moveStart);
      setAppointments((current) =>
        current.map((item) => (item.id === moved.id ? moved : item)),
      );
      setNotice(t("movedNotice"));
      clearMove();
      if (!(await load(true))) setError(t("refreshFailed"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("moveFailed"),
      );
    } finally {
      setPendingId(null);
    }
  };

  return {
    principal,
    timeZone,
    today,
    now,
    appointments,
    services,
    workers,
    loading,
    error,
    notice,
    movingId,
    moveDate,
    moveSlots,
    moveStart,
    setMoveStart,
    pendingId,
    cancellationEnabled,
    rescheduleEnabled,
    changeCutoffMinutes,
    confirmId,
    setConfirmId,
    reload: load,
    cancel,
    loadMoveSlots,
    openMove,
    move,
  };
}

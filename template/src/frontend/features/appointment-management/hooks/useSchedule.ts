"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  fetchAvailability,
  fetchSchedule,
  fetchSettings,
  moveAppointment,
} from "../api/appointments.api";
import type { Appointment, Slot } from "../types/appointment";

export function useSchedule() {
  const { principal, timeZone } = useSession();
  const { t } = useLocale();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(() => todayInZone(timeZone));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [moveDate, setMoveDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [moveStart, setMoveStart] = useState("");
  const [pending, setPending] = useState(false);
  const [cancellationEnabled, setCancellationEnabled] = useState(true);
  const [rescheduleEnabled, setRescheduleEnabled] = useState(true);
  const [changeCutoffMinutes, setChangeCutoffMinutes] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const moveRequest = useRef(0);
  const scheduleRequest = useRef(0);
  const now = useNow();
  const today = todayInZone(timeZone);

  const visibleWorkers = useMemo(() => {
    if (!principal) return [];
    if (principal.role === "administrator") return workers;
    return workers.filter((worker) => principal.workerIds.includes(worker.id));
  }, [principal, workers]);

  const clearMove = () => {
    moveRequest.current += 1;
    setMoving(null);
    setMoveDate("");
    setSlots([]);
    setMoveStart("");
  };

  const loadCatalog = async () => {
    const [catalog, staff, settings] = await Promise.all([
      fetchServices(),
      fetchWorkers(),
      fetchSettings(),
    ]);
    setServices(catalog.services);
    setWorkers(staff.workers);
    setCancellationEnabled(settings.cancellationEnabled);
    setRescheduleEnabled(settings.rescheduleEnabled);
    setChangeCutoffMinutes(settings.changeCutoffMinutes);
    return staff.workers;
  };

  const loadSchedule = async (id: string, day: string, keepLocal = false) => {
    const requestId = ++scheduleRequest.current;
    setLoading(true);
    if (!keepLocal) setError("");
    try {
      const result = await fetchSchedule(id, day);
      if (requestId !== scheduleRequest.current) return true;
      setAppointments(result.appointments);
      setMoving((current) => {
        if (!current) return current;
        const next = result.appointments.find((item) => item.id === current.id);
        if (
          !next ||
          next.status !== "booked" ||
          next.workerId !== id ||
          current.workerId !== id
        ) {
          moveRequest.current += 1;
          setSlots([]);
          setMoveStart("");
          return null;
        }
        return next;
      });
      return true;
    } catch (caught) {
      if (requestId !== scheduleRequest.current) return false;
      if (!keepLocal) {
        setAppointments([]);
        clearMove();
        setError(
          caught instanceof ApiError
            ? localizeApiError(caught, t)
            : t("scheduleFailed"),
        );
      }
      return false;
    } finally {
      if (requestId === scheduleRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal || principal.role === "customer") {
      clearMove();
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const staff = await loadCatalog();
        if (cancelled) return;
        const allowed =
          principal.role === "administrator"
            ? staff
            : staff.filter((worker) => principal.workerIds.includes(worker.id));
        const nextId = allowed[0]?.id ?? "";
        setWorkerId(nextId);
        if (!nextId) setLoading(false);
      } catch {
        if (!cancelled) {
          setError(t("scheduleFailed"));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  useEffect(() => {
    clearMove();
    setNotice("");
    if (!principal || principal.role === "customer" || !workerId) return;
    if (!date) {
      scheduleRequest.current += 1;
      setAppointments([]);
      setError("");
      setLoading(false);
      return;
    }
    void loadSchedule(workerId, date);
  }, [principal, workerId, date]);

  useEffect(() => {
    if (!moving) return;
    if (!changeStillOpen(moving.start, changeCutoffMinutes, now)) clearMove();
  }, [changeCutoffMinutes, moving, now]);

  const cancel = async (id: string) => {
    if (pending) return;
    setPending(true);
    setNotice("");
    setError("");
    try {
      await cancelAppointment(id);
      if (moving?.id === id) clearMove();
      setAppointments((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item,
        ),
      );
      setNotice(t("staffCancelledNotice"));
      if (!(await loadSchedule(workerId, date, true))) setError(t("refreshFailed"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("cancelFailed"),
      );
    } finally {
      setPending(false);
      setConfirmId(null);
    }
  };

  const loadMoveSlots = async (appointment: Appointment, day: string) => {
    const requestId = ++moveRequest.current;
    setMoveDate(day);
    setMoveStart("");
    if (!day) {
      setSlots([]);
      return;
    }
    try {
      const result = await fetchAvailability({
        serviceId: appointment.serviceId,
        workerId: appointment.workerId,
        date: day,
        excludeAppointmentId: appointment.id,
      });
      if (requestId !== moveRequest.current) return;
      setSlots(result.slots);
    } catch (caught) {
      if (requestId !== moveRequest.current) return;
      setSlots([]);
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("timesFailed"),
      );
    }
  };

  const openMove = async (appointment: Appointment) => {
    if (
      appointment.status !== "booked" ||
      pending ||
      !changeStillOpen(appointment.start, changeCutoffMinutes, now)
    ) {
      return;
    }
    setMoving(appointment);
    setError("");
    const appointmentDate = dateInZone(appointment.start, timeZone);
    const initialDate = appointmentDate < today ? today : appointmentDate;
    await loadMoveSlots(appointment, initialDate);
  };

  const move = async () => {
    if (!moving || !moveStart || pending) return;
    const targetId = moving.id;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const moved = await moveAppointment(targetId, moveStart);
      setAppointments((current) =>
        current.map((item) => (item.id === moved.id ? moved : item)),
      );
      setNotice(t("staffMovedNotice"));
      clearMove();
      if (!(await loadSchedule(workerId, date, true))) setError(t("refreshFailed"));
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? localizeApiError(caught, t)
          : t("moveFailed"),
      );
    } finally {
      setPending(false);
    }
  };

  return {
    principal,
    timeZone,
    today,
    now,
    services,
    workerId,
    setWorkerId,
    date,
    setDate,
    appointments,
    loading,
    error,
    notice,
    moving,
    moveDate,
    slots,
    moveStart,
    setMoveStart,
    pending,
    cancellationEnabled,
    rescheduleEnabled,
    changeCutoffMinutes,
    visibleWorkers,
    confirmId,
    setConfirmId,
    cancel,
    loadMoveSlots,
    openMove,
    move,
  };
}

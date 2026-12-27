"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiError } from "@/frontend/lib/api";
import { feedbackMessage, localizeApiError } from "@/frontend/lib/errors";
import { todayInZone } from "@/frontend/lib/format";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { useSession } from "@/frontend/providers/SessionProvider";
import { fetchServices } from "@/frontend/features/service-management/public";
import { fetchWorkers } from "@/frontend/features/worker-management/public";
import {
  bookAppointment,
  fetchAvailability,
  fetchSettings,
} from "../api/appointments.api";
import type { Appointment, Slot } from "../types/appointment";
import type { Service } from "@/frontend/features/service-management/public";
import type { Worker } from "@/frontend/features/worker-management/public";

export function useBooking() {
  const { principal, timeZone } = useSession();
  const { t } = useLocale();
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);
  const [bookingEnabled, setBookingEnabled] = useState(true);
  const [guestBookingEnabled, setGuestBookingEnabled] = useState(true);
  const today = todayInZone(timeZone);

  useEffect(() => {
    if (principal && principal.role !== "customer") return;
    let cancelled = false;
    (async () => {
      try {
        const catalog = await fetchServices();
        const staff = await fetchWorkers();
        const settings = await fetchSettings();
        if (cancelled) return;
        setServices(catalog.services);
        setWorkers(staff.workers);
        setBookingEnabled(settings.bookingEnabled);
        setGuestBookingEnabled(settings.guestBookingEnabled);
        setServiceId(catalog.services[0]?.id ?? "");
        setWorkerId(staff.workers[0]?.id ?? "");
        setDate((current) => current || todayInZone(catalog.timeZone));
      } catch (caught) {
        if (!cancelled) setError(feedbackMessage(caught, t, "catalogFailed"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [principal, t]);

  useEffect(() => {
    if (!serviceId || !workerId || !date) {
      setSlots([]);
      setSlot("");
      setSlotsLoading(false);
      return;
    }
    let cancelled = false;
    setSlotsLoading(true);
    setSlot("");
    setError("");
    (async () => {
      try {
        const result = await fetchAvailability({ serviceId, workerId, date });
        if (!cancelled) setSlots(result.slots);
      } catch {
        if (!cancelled) {
          setSlots([]);
          setError(t("timesFailed"));
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, serviceId, workerId, t]);

  const selectedService = useMemo(
    () => services.find((service) => service.id === serviceId),
    [serviceId, services],
  );
  const selectedWorker = workers.find((worker) => worker.id === confirmed?.workerId);

  const refreshSlots = async () => {
    if (!date) {
      setSlots([]);
      setSlot("");
      return;
    }
    const result = await fetchAvailability({ serviceId, workerId, date });
    setSlots(result.slots);
    setSlot("");
  };

  const confirm = async () => {
    if (!slot || pending) return;
    if (!principal) {
      setError(t("signInToBook"));
      return;
    }
    setPending(true);
    setError("");
    setConfirmed(null);
    try {
      const appointment = await bookAppointment({ start: slot, serviceId, workerId });
      setConfirmed(appointment);
      try {
        await refreshSlots();
      } catch {
        setError(t("bookedRefreshFailed"));
      }
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError(t("slotTaken"));
        try {
          await refreshSlots();
        } catch {
          setError(t("slotTaken"));
        }
      } else if (caught instanceof ApiError) {
        setError(localizeApiError(caught, t));
        if (caught.status === 400) {
          try {
            await refreshSlots();
          } catch {
            /* keep the booking error */
          }
        }
      } else {
        setError(t("bookFailed"));
      }
    } finally {
      setPending(false);
    }
  };

  return {
    principal,
    timeZone,
    today,
    services,
    workers,
    serviceId,
    setServiceId,
    workerId,
    setWorkerId,
    date,
    setDate,
    slots,
    slot,
    setSlot,
    loading,
    slotsLoading,
    pending,
    error,
    confirmed,
    bookingEnabled,
    guestBookingEnabled,
    selectedService,
    selectedWorker,
    confirm,
  };
}

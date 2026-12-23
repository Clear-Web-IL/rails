"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../ui/api";
import { minutesToTime, timeToMinutes, weekdayName } from "../ui/format";
import { useSession } from "../ui/session";
import type { Hours, Service, Worker } from "../ui/types";

type CapabilitySettings = {
  bookingEnabled: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  workerMode: "single" | "multiple";
};

export default function AdminPage() {
  const { principal } = useSession();
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [denied, setDenied] = useState(false);
  const [settings, setSettings] = useState<CapabilitySettings | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const catalog = await api<{ services: Service[] }>("/api/services", {
        token: null,
      });
      const staff = await api<{ workers: Worker[] }>("/api/workers", {
        token: null,
      });
      setServices(catalog.services);
      setWorkers(staff.workers);
      try {
        const current = await api<CapabilitySettings>("/api/settings", {
          token: null,
        });
        setSettings(current);
      } catch {
        setSettings(null);
      }
    } catch {
      setError("Settings could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!principal) return;
    if (principal.role !== "administrator") {
      setDenied(true);
      setLoading(false);
      return;
    }
    void load();
  }, [principal]);

  const saveService = async (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setNotice("");
    try {
      await api("/api/services/" + id, {
        method: "PATCH",
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          durationMinutes: Number(form.get("durationMinutes")),
        }),
      });
      setNotice(
        "Service updated. Existing appointment intervals stay as stored. Future availability uses the new duration.",
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The service could not be updated.",
      );
    }
  };

  const saveHours = async (event: FormEvent<HTMLFormElement>, worker: Worker) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const hours: Hours[] = [];
    for (const weekday of [1, 2, 3, 4, 5, 6, 7]) {
      const start = String(form.get("start-" + weekday) ?? "");
      const end = String(form.get("end-" + weekday) ?? "");
      if (!start || !end) continue;
      hours.push({
        weekday,
        startMinute: timeToMinutes(start),
        endMinute: timeToMinutes(end),
      });
    }
    setError("");
    setNotice("");
    try {
      await api("/api/workers/" + worker.id + "/hours", {
        method: "PUT",
        body: JSON.stringify({ hours }),
      });
      setNotice(
        "Working hours updated. Existing bookings stay on the schedule even if they now sit outside the new hours.",
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Working hours could not be updated.",
      );
    }
  };

  if (!principal) return <p className="muted">Sign in to manage settings.</p>;
  if (denied || principal.role !== "administrator") {
    return (
      <p className="error" data-testid="admin-denied">
        Administrative settings are only available to an administrator.
      </p>
    );
  }
  if (loading) return <p className="muted">Loading settings…</p>;

  return (
    <section className="stack">
      <h1>Business settings</h1>
      <p className="muted">
        Catalog and hour edits change future availability. They do not rewrite
        or cancel stored appointment intervals.
      </p>
      {error ? (
        <p className="error" data-testid="admin-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="ok" data-testid="admin-notice">
          {notice}
        </p>
      ) : null}
      {settings ? (
        <form
          className="card stack"
          data-testid="capability-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setError("");
            setNotice("");
            try {
              const next = await api<CapabilitySettings>("/api/settings", {
                method: "PATCH",
                body: JSON.stringify({
                  bookingEnabled: form.get("bookingEnabled") === "on",
                  cancellationEnabled: form.get("cancellationEnabled") === "on",
                  rescheduleEnabled: form.get("rescheduleEnabled") === "on",
                  changeCutoffMinutes: Number(form.get("changeCutoffMinutes")),
                  workerMode: String(form.get("workerMode")),
                }),
              });
              setSettings(next);
              setNotice(
                "Capability settings updated. Existing appointments stay stored.",
              );
              await load();
            } catch (caught) {
              setError(
                caught instanceof ApiError
                  ? caught.message
                  : "Capability settings could not be updated.",
              );
            }
          }}
        >
          <h2>Capabilities</h2>
          <label>
            <input
              type="checkbox"
              name="bookingEnabled"
              data-testid="setting-booking"
              defaultChecked={settings.bookingEnabled}
            />
            Booking enabled
          </label>
          <label>
            <input
              type="checkbox"
              name="cancellationEnabled"
              data-testid="setting-cancellation"
              defaultChecked={settings.cancellationEnabled}
            />
            Cancellation enabled
          </label>
          <label>
            <input
              type="checkbox"
              name="rescheduleEnabled"
              data-testid="setting-reschedule"
              defaultChecked={settings.rescheduleEnabled}
            />
            Reschedule enabled
          </label>
          <label>
            Change cutoff in minutes
            <input
              type="number"
              min={0}
              name="changeCutoffMinutes"
              data-testid="setting-cutoff"
              defaultValue={settings.changeCutoffMinutes}
            />
          </label>
          <label>
            Worker mode
            <select
              name="workerMode"
              data-testid="setting-worker-mode"
              defaultValue={settings.workerMode}
            >
              <option value="multiple">Multiple workers</option>
              <option value="single">Single worker</option>
            </select>
          </label>
          <button data-testid="save-capabilities" type="submit">
            Save capabilities
          </button>
        </form>
      ) : null}
      {services.map((service) => (
        <form
          className="card stack"
          key={service.id}
          data-testid={"service-form-" + service.id}
          onSubmit={(event) => saveService(event, service.id)}
        >
          <h2>{service.name}</h2>
          <label>
            Name
            <input
              name="name"
              data-testid={"service-name-" + service.id}
              defaultValue={service.name}
            />
          </label>
          <label>
            Duration in minutes
            <input
              name="durationMinutes"
              data-testid={"service-duration-" + service.id}
              type="number"
              min={1}
              defaultValue={service.durationMinutes}
            />
          </label>
          <button data-testid={"save-service-" + service.id} type="submit">
            Save service
          </button>
        </form>
      ))}
      {workers.map((worker) => (
        <form
          className="card stack"
          key={worker.id}
          data-testid={"hours-form-" + worker.id}
          onSubmit={(event) => saveHours(event, worker)}
        >
          <h2>{worker.name} hours</h2>
          {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
            const current = worker.hours.find((item) => item.weekday === weekday);
            return (
              <div className="row" key={weekday}>
                <span>{weekdayName(weekday)}</span>
                <label>
                  Start
                  <input
                    type="time"
                    name={"start-" + weekday}
                    data-testid={worker.id + "-start-" + weekday}
                    defaultValue={
                      current ? minutesToTime(current.startMinute) : ""
                    }
                  />
                </label>
                <label>
                  End
                  <input
                    type="time"
                    name={"end-" + weekday}
                    data-testid={worker.id + "-end-" + weekday}
                    defaultValue={current ? minutesToTime(current.endMinute) : ""}
                  />
                </label>
              </div>
            );
          })}
          <button data-testid={"save-hours-" + worker.id} type="submit">
            Save hours
          </button>
        </form>
      ))}
    </section>
  );
}

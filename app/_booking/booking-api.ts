import type { Appointment } from "@/src/entities/models/appointment";

export type Booking = Pick<
  Appointment,
  "id" | "start" | "end" | "workerId" | "serviceId" | "status"
>;

export class BookingRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function bookingRequest(url: string, init?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...init });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new BookingRequestError(
      response.status,
      typeof body?.error === "string" ? body.error : "Request failed. Please try again.",
    );
  }
  return response;
}

export function postJson(url: string, body: object) {
  return bookingRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function bookingErrorMessage(error: unknown, fallback: string) {
  return error instanceof BookingRequestError ? error.message : fallback;
}

export function bookingTimeFormatter(timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "shortOffset",
  });
}

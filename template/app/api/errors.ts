import {
  ChangeRejected,
  Forbidden,
  InvalidBooking,
  PastStart,
  SlotTaken,
  Unauthenticated,
  UnknownAppointment,
  UnknownCatalog,
  UnknownCustomer,
  InvalidAccount,
  AccountExists,
  TooManyRequests,
  OtpUnavailable,
} from "@/src/core/errors";
import { log } from "@/src/core/log";

const invalidCodes: Record<string, string> = {
  "Invalid booking": "invalid_booking",
  "Invalid availability query": "invalid_availability",
  "Invalid appointment": "invalid_appointment",
  "Invalid appointment change": "invalid_change",
  "Invalid profile": "invalid_profile",
  "Invalid customer": "invalid_customer",
  "Invalid settings": "invalid_settings",
  "Invalid service": "invalid_service",
  "Invalid hours": "invalid_hours",
  "Invalid schedule query": "invalid_schedule",
  "Invalid customer query": "invalid_customer_query",
  "Invalid customer profile": "invalid_customer_profile",
  "Invalid settings query": "invalid_settings_query",
  "Invalid settings update": "invalid_settings_update",
  "Invalid catalog query": "invalid_catalog",
  "Invalid working hours": "invalid_working_hours",
  "Invalid session": "invalid_session",
  "Invalid service update": "invalid_service_update",
  "Invalid worker update": "invalid_worker_update",
  "Invalid worker": "invalid_worker",
  "Service in use": "catalog_in_use",
  "Worker in use": "catalog_in_use",
  "Customer in use": "catalog_in_use",
  "Invalid appointment query": "invalid_appointment_query",
  "Invalid reschedule": "invalid_reschedule",
  "Invalid cancellation": "invalid_cancellation",
  "Invalid account": "invalid_account",
};

function body(
  error: string,
  code: string,
  field?: string,
): { error: string; code: string; field?: string } {
  return field ? { error, code, field } : { error, code };
}

export function errorResponse(
  error: unknown,
  invalidMessage: string,
  rejectedMessage?: string,
) {
  if (error instanceof Unauthenticated)
    return Response.json(body("Unauthenticated", error.code), {
      status: 401,
    });
  if (error instanceof Forbidden)
    return Response.json(body("Forbidden", "forbidden"), { status: 403 });
  if (error instanceof InvalidAccount)
    return Response.json(body("Invalid account", error.code, error.field), {
      status: 400,
    });
  if (error instanceof AccountExists)
    return Response.json(body("Account already exists", "account_exists"), {
      status: 409,
    });
  if (error instanceof TooManyRequests)
    return Response.json(body("Too many requests", "too_many_requests"), {
      status: 429,
    });
  if (error instanceof OtpUnavailable)
    return Response.json(
      body("OTP delivery is not configured.", "otp_unavailable"),
      { status: 404 },
    );
  if (error instanceof PastStart)
    return Response.json(body("That time has already passed.", "past_start"), {
      status: 400,
    });
  if (error instanceof InvalidBooking)
    return Response.json(
      body(
        invalidMessage,
        error.code !== "invalid_booking"
          ? error.code
          : (invalidCodes[invalidMessage] ?? "invalid_booking"),
        error.field,
      ),
      { status: 400 },
    );
  if (error instanceof UnknownAppointment)
    return Response.json(body("Unknown appointment", "unknown_appointment"), {
      status: 404,
    });
  if (error instanceof UnknownCatalog)
    return Response.json(body("Unknown catalog item", "unknown_catalog"), {
      status: 404,
    });
  if (error instanceof UnknownCustomer)
    return Response.json(body("Unknown customer", "unknown_customer"), {
      status: 404,
    });
  if (error instanceof ChangeRejected && error.code === "catalog_in_use")
    return Response.json(body("Catalog item is in use", "catalog_in_use"), {
      status: 409,
    });
  if (error instanceof ChangeRejected && rejectedMessage)
    return Response.json(
      body(
        rejectedMessage,
        error.code !== "change_rejected"
          ? error.code
          : rejectedMessage === "Cancellation rejected"
            ? "cancel_rejected"
            : rejectedMessage === "Reschedule rejected"
              ? "reschedule_rejected"
              : "change_rejected",
      ),
      { status: 409 },
    );
  if (error instanceof SlotTaken)
    return Response.json(body("Overlapping appointment", "slot_taken"), {
      status: 409,
    });
  log("error", "request_failed", {
    name: error instanceof Error ? error.name : "unknown",
  });
  return Response.json(body("Request failed", "unexpected"), { status: 500 });
}

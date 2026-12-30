import type { MessageKey } from "@/frontend/i18n/config";
import { ApiError } from "@/frontend/lib/api";

const apiErrors: Record<string, MessageKey> = {
  Unauthenticated: "errorUnauthenticated",
  Forbidden: "errorForbidden",
  "Invalid booking": "errorInvalidBooking",
  "Invalid availability query": "errorInvalidAvailability",
  "Invalid appointment": "errorInvalidAppointment",
  "Invalid appointment change": "errorInvalidChange",
  "Unknown appointment": "errorUnknownAppointment",
  "Unknown catalog item": "errorUnknownCatalog",
  "Unknown customer": "errorUnknownCustomer",
  "Overlapping appointment": "errorOverlap",
  "That time has already passed.": "errorPastStart",
  "The appointment can no longer be changed.": "errorChangeRejected",
  "Invalid profile": "errorInvalidProfile",
  "Invalid customer": "errorInvalidCustomer",
  "Invalid settings": "errorInvalidSettings",
  "Invalid service": "errorInvalidService",
  "Invalid hours": "errorInvalidHours",
  "Invalid schedule query": "errorInvalidSchedule",
  "Invalid customer query": "errorInvalidCustomerQuery",
  "Invalid customer profile": "errorInvalidCustomerProfile",
  "Invalid settings query": "errorInvalidSettingsQuery",
  "Invalid settings update": "errorInvalidSettingsUpdate",
  "Invalid catalog query": "errorInvalidCatalog",
  "Invalid working hours": "errorInvalidWorkingHours",
  "Invalid session": "errorInvalidSession",
  "Invalid service update": "errorInvalidServiceUpdate",
  "Invalid worker update": "errorInvalidWorkerUpdate",
  "Catalog item is in use": "errorCatalogInUse",
  "Invalid appointment query": "errorInvalidAppointmentQuery",
  "Invalid reschedule": "errorInvalidReschedule",
  "Reschedule rejected": "errorRescheduleRejected",
  "Cancellation rejected": "errorCancelRejected",
  "Invalid cancellation": "errorInvalidCancellation",
  "Invalid account": "errorInvalidAccount",
  "Account already exists": "accountExists",
  "Too many requests": "errorTooManyRequests",
  "OTP delivery is not configured.": "errorOtpUnavailable",
  "Request failed": "error",
};

const apiCodes: Record<string, MessageKey> = {
  unauthenticated: "errorUnauthenticated",
  forbidden: "errorForbidden",
  invalid_booking: "errorInvalidBooking",
  invalid_availability: "errorInvalidAvailability",
  invalid_appointment: "errorInvalidAppointment",
  invalid_change: "errorInvalidChange",
  unknown_appointment: "errorUnknownAppointment",
  unknown_catalog: "errorUnknownCatalog",
  unknown_customer: "errorUnknownCustomer",
  slot_taken: "errorOverlap",
  past_start: "errorPastStart",
  change_rejected: "errorChangeRejected",
  cancel_rejected: "errorCancelRejected",
  reschedule_rejected: "errorRescheduleRejected",
  invalid_profile: "errorInvalidProfile",
  invalid_customer: "errorInvalidCustomer",
  invalid_settings: "errorInvalidSettings",
  invalid_service: "errorInvalidService",
  invalid_hours: "errorInvalidHours",
  invalid_schedule: "errorInvalidSchedule",
  invalid_customer_query: "errorInvalidCustomerQuery",
  invalid_customer_profile: "errorInvalidCustomerProfile",
  invalid_settings_query: "errorInvalidSettingsQuery",
  invalid_settings_update: "errorInvalidSettingsUpdate",
  invalid_catalog: "errorInvalidCatalog",
  invalid_working_hours: "errorInvalidWorkingHours",
  invalid_session: "errorInvalidSession",
  invalid_service_update: "errorInvalidServiceUpdate",
  invalid_worker_update: "errorInvalidWorkerUpdate",
  catalog_in_use: "errorCatalogInUse",
  invalid_appointment_query: "errorInvalidAppointmentQuery",
  invalid_reschedule: "errorInvalidReschedule",
  invalid_cancellation: "errorInvalidCancellation",
  invalid_account: "errorInvalidAccount",
  invalid_identifier: "errorInvalidIdentifier",
  invalid_password: "errorInvalidPassword",
  account_exists: "accountExists",
  too_many_requests: "errorTooManyRequests",
  otp_unavailable: "errorOtpUnavailable",
  contact_unconfigured: "contactDisabled",
  invalid_contact: "contactRequired",
  contact_rate_limited: "contactRateLimited",
  network: "errorNetwork",
  timeout: "errorTimeout",
  malformed: "errorMalformed",
  unexpected: "error",
  unavailable: "errorUnavailable",
  invalid_credentials: "credentialsRejected",
  otp_invalid: "otpInvalid",
  invalid_recovery_token: "resetFailed",
  booking_disabled: "bookingDisabled",
  missing_catalog: "errorUnknownCatalog",
  worker_mode: "errorInvalidBooking",
  outside_hours: "errorInvalidBooking",
  invalid_start: "errorInvalidBooking",
};

export function localizeApiError(
  error: string | { message: string; code?: string; status?: number },
  t: (key: MessageKey) => string,
) {
  if (typeof error !== "string") {
    if (error.status === 0 && error.code === "timeout") return t("errorTimeout");
    if (error.status === 0) return t("errorNetwork");
    if (error.status === 503) return t("errorUnavailable");
    if (error.code && apiCodes[error.code]) return t(apiCodes[error.code]);
    if (error.code) return t("error");
    error = error.message;
  }
  const key = apiErrors[error];
  return key ? t(key) : t("error");
}

export function feedbackMessage(
  caught: unknown,
  t: (key: MessageKey) => string,
  fallback: MessageKey,
) {
  if (caught instanceof ApiError) return localizeApiError(caught, t);
  return t(fallback);
}

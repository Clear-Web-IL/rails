import type { MessageKey } from "@/frontend/i18n/config";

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
  "Invalid appointment query": "errorInvalidAppointmentQuery",
  "Invalid reschedule": "errorInvalidReschedule",
  "Reschedule rejected": "errorRescheduleRejected",
  "Cancellation rejected": "errorCancelRejected",
  "Invalid cancellation": "errorInvalidCancellation",
  "Request failed": "error",
};

export function localizeApiError(
  message: string,
  t: (key: MessageKey) => string,
) {
  const key = apiErrors[message];
  return key ? t(key) : message;
}

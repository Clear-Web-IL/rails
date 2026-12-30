export class InvalidBooking extends Error {
  readonly code: string;
  readonly field?: string;
  constructor(code = "invalid_booking", field?: string) {
    super();
    this.code = code;
    this.field = field;
  }
}
export class PastStart extends InvalidBooking {
  readonly code = "past_start";
}
export class SlotTaken extends Error {
  readonly code = "slot_taken";
}
export class UnknownAppointment extends Error {
  readonly code = "unknown_appointment";
}
export class ChangeRejected extends Error {
  readonly code: string;
  constructor(code = "change_rejected") {
    super();
    this.code = code;
  }
}
export class Unauthenticated extends Error {
  readonly code: string;
  constructor(code = "unauthenticated") {
    super();
    this.code = code;
  }
}
export class Forbidden extends Error {
  readonly code = "forbidden";
}
export class UnknownCatalog extends Error {
  readonly code = "unknown_catalog";
}
export class UnknownCustomer extends Error {
  readonly code = "unknown_customer";
}
export class InvalidAccount extends Error {
  readonly code: string;
  readonly field?: string;
  constructor(code = "invalid_account", field?: string) {
    super();
    this.code = code;
    this.field = field;
  }
}
export class AccountExists extends Error {
  readonly code = "account_exists";
}
export class TooManyRequests extends Error {
  readonly code = "too_many_requests";
}
export class OtpUnavailable extends Error {
  readonly code = "otp_unavailable";
}

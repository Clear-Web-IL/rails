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

export function errorResponse(
  error: unknown,
  invalidMessage: string,
  rejectedMessage?: string,
) {
  if (error instanceof Unauthenticated)
    return Response.json({ error: "Unauthenticated" }, { status: 401 });
  if (error instanceof Forbidden)
    return Response.json({ error: "Forbidden" }, { status: 403 });
  if (error instanceof InvalidAccount)
    return Response.json({ error: "Invalid account" }, { status: 400 });
  if (error instanceof AccountExists)
    return Response.json({ error: "Account already exists" }, { status: 409 });
  if (error instanceof TooManyRequests)
    return Response.json({ error: "Too many requests" }, { status: 429 });
  if (error instanceof OtpUnavailable)
    return Response.json({ error: "OTP delivery is not configured." }, { status: 404 });
  if (error instanceof PastStart)
    return Response.json(
      { error: "That time has already passed." },
      { status: 400 },
    );
  if (error instanceof InvalidBooking)
    return Response.json({ error: invalidMessage }, { status: 400 });
  if (error instanceof UnknownAppointment)
    return Response.json({ error: "Unknown appointment" }, { status: 404 });
  if (error instanceof UnknownCatalog)
    return Response.json({ error: "Unknown catalog item" }, { status: 404 });
  if (error instanceof UnknownCustomer)
    return Response.json({ error: "Unknown customer" }, { status: 404 });
  if (error instanceof ChangeRejected && rejectedMessage)
    return Response.json({ error: rejectedMessage }, { status: 409 });
  if (error instanceof SlotTaken)
    return Response.json({ error: "Overlapping appointment" }, { status: 409 });
  throw error;
}

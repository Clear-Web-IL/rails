import type { IdentifierKind } from "@/src/entities/models/otp-challenge";

export interface IOtpDeliveryService {
  send(kind: IdentifierKind, value: string, code: string): Promise<void>;
}

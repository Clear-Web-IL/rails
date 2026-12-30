import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import type { IdentifierKind } from "@/src/entities/models/otp-challenge";

export class OtpDeliveryServiceMock implements IOtpDeliveryService {
  readonly sent: { kind: IdentifierKind; value: string; code: string }[] = [];

  async send(
    kind: IdentifierKind,
    value: string,
    code: string,
  ): Promise<void> {
    this.sent.push({ kind, value, code });
  }
}

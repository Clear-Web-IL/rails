import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import type { IdentifierKind } from "@/src/entities/models/otp-challenge";

export class OtpDeliveryService implements IOtpDeliveryService {
  async send(
    _kind: IdentifierKind,
    _value: string,
    _code: string,
  ): Promise<void> {
    return;
  }
}

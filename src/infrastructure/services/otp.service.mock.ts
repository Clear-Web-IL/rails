import type { IOtpService } from "@/src/application/services/otp.service.interface";

export class OtpServiceMock implements IOtpService {
  generateCode(): string {
    return "123456";
  }

  async hash(code: string): Promise<string> {
    return `otp:${code}`;
  }

  async verify(code: string, codeHash: string): Promise<boolean> {
    return codeHash === `otp:${code}`;
  }
}

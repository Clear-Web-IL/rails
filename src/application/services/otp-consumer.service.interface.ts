import type {
  IdentifierKind,
  OtpPurpose,
} from "@/src/entities/models/otp-challenge";

export type OtpAction<T> = {
  kind: IdentifierKind;
  value: string;
  purpose: OtpPurpose;
  code: string;
  now: number;
  execute(): Promise<T>;
};

export interface IOtpConsumer {
  /** Commits a matching code only if the action succeeds. */
  run<T>(prepare: () => Promise<OtpAction<T>>): Promise<T>;
}

import type {
  IdentifierKind,
  OtpChallenge,
  OtpPurpose,
} from "@/src/entities/models/otp-challenge";

export interface IOtpChallengesRepository {
  get(
    kind: IdentifierKind,
    value: string,
    purpose: OtpPurpose,
  ): Promise<OtpChallenge | null>;
  save(challenge: OtpChallenge): Promise<OtpChallenge>;
  delete(
    kind: IdentifierKind,
    value: string,
    purpose: OtpPurpose,
  ): Promise<boolean>;
}

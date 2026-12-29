import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import {
  otpChallengeSchema,
  type IdentifierKind,
  type OtpChallenge,
  type OtpPurpose,
} from "@/src/entities/models/otp-challenge";

function challengeKey(
  kind: IdentifierKind,
  value: string,
  purpose: OtpPurpose,
): string {
  return `${kind}:${value}:${purpose}`;
}

export class OtpChallengesRepository implements IOtpChallengesRepository {
  constructor(private readonly challenges = new Map<string, OtpChallenge>()) {}

  async get(
    kind: IdentifierKind,
    value: string,
    purpose: OtpPurpose,
  ): Promise<OtpChallenge | null> {
    const challenge = this.challenges.get(challengeKey(kind, value, purpose));
    return challenge ? otpChallengeSchema.parse(challenge) : null;
  }

  async save(challenge: OtpChallenge): Promise<OtpChallenge> {
    const saved = otpChallengeSchema.parse(challenge);
    this.challenges.set(
      challengeKey(saved.kind, saved.value, saved.purpose),
      saved,
    );
    return { ...saved };
  }

  async delete(
    kind: IdentifierKind,
    value: string,
    purpose: OtpPurpose,
  ): Promise<boolean> {
    return this.challenges.delete(challengeKey(kind, value, purpose));
  }

  async consume(
    kind: IdentifierKind,
    value: string,
    purpose: OtpPurpose,
    now: number,
    maxAttempts: number,
    expectedCodeHash: string,
    matches: boolean,
  ): Promise<"ok" | "missing" | "expired" | "locked" | "mismatch"> {
    const key = challengeKey(kind, value, purpose);
    const challenge = this.challenges.get(key);
    if (!challenge) {
      return "missing";
    }
    if (challenge.expiresAt <= now) {
      this.challenges.delete(key);
      return "expired";
    }
    if (challenge.attempts >= maxAttempts) {
      return "locked";
    }
    if (challenge.codeHash !== expectedCodeHash) {
      return "mismatch";
    }
    if (!matches) {
      this.challenges.set(key, {
        ...challenge,
        attempts: challenge.attempts + 1,
      });
      return "mismatch";
    }
    this.challenges.delete(key);
    return "ok";
  }
}

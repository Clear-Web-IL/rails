import { expect, it, vi } from "vitest";

import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import { requestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import { OTP_TTL_MS, type RequestOtp } from "@/src/entities/models/otp-challenge";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { OtpServiceMock } from "@/src/infrastructure/services/otp.service.mock";

const destination = {
  kind: "email",
  value: "guest@example.test",
  purpose: "register",
} as const satisfies RequestOtp;
const variant = { ...destination, value: " Guest@Example.test " };

function fixture() {
  const accounts = new AccountsRepositoryMock();
  const challenges = new OtpChallengesRepository();
  const otp = new OtpServiceMock();
  const clock = new ClockServiceMock();
  const send = vi.fn<IOtpDeliveryService["send"]>().mockResolvedValue(undefined);
  vi.spyOn(otp, "generateCode")
    .mockReturnValueOnce("111111")
    .mockReturnValueOnce("222222")
    .mockReturnValueOnce("333333");
  const createRequest = () =>
    requestOtpUseCase(accounts, challenges, otp, { send }, clock);
  const getChallenge = () =>
    challenges.get(destination.kind, destination.value, destination.purpose);
  return {
    challenges,
    otp,
    clock,
    send,
    createRequest,
    request: createRequest(),
    getChallenge,
  };
}

function nextTurn() {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

it("preserves the prior challenge during a failed delivery and lets a queued resend replace it", async () => {
  const { challenges, clock, send, request, getChallenge } = fixture();
  await request(destination);
  const oldChallenge = await challenges.save({
    ...destination,
    codeHash: "otp:111111",
    expiresAt: clock.now() + OTP_TTL_MS - 1_000,
    attempts: 2,
  });
  const failure = new Error("Delivery failed");
  const sending = Promise.withResolvers<void>();
  const finishSend = Promise.withResolvers<void>();
  send.mockImplementationOnce(async () => {
    sending.resolve();
    await finishSend.promise;
    throw failure;
  });
  let challengeAtRetry: Awaited<ReturnType<typeof getChallenge>> = null;
  send.mockImplementationOnce(async () => {
    challengeAtRetry = await getChallenge();
  });

  const resend = request(variant);
  const rejection = expect(resend).rejects.toBe(failure);
  await sending.promise;
  const challengeDuringSend = await getChallenge();
  const retry = request(destination);
  finishSend.resolve();
  await rejection;
  await retry;

  expect(challengeDuringSend).toEqual(oldChallenge);
  expect(challengeAtRetry).toEqual(oldChallenge);
  expect(await getChallenge()).toEqual({
    ...destination,
    codeHash: "otp:333333",
    expiresAt: clock.now() + OTP_TTL_MS,
    attempts: 0,
  });
});

it("starts same-key requests in order and waits for both delivery and persistence", async () => {
  const { challenges, send, createRequest, request, getChallenge } = fixture();
  const sending = Promise.withResolvers<void>();
  const finishSend = Promise.withResolvers<void>();
  const saving = Promise.withResolvers<void>();
  const finishSave = Promise.withResolvers<void>();
  send.mockImplementationOnce(async () => {
    sending.resolve();
    await finishSend.promise;
  });
  const save = challenges.save.bind(challenges);
  vi.spyOn(challenges, "save").mockImplementationOnce(async (challenge) => {
    saving.resolve();
    await finishSave.promise;
    return save(challenge);
  });

  const completed: string[] = [];
  const first = request(variant).then(() => completed.push("first"));
  const second = createRequest()(destination).then(() => completed.push("second"));
  const third = request(variant).then(() => completed.push("third"));
  await sending.promise;
  await nextTurn();
  const sentDuringDelivery = send.mock.calls.length;
  finishSend.resolve();
  await saving.promise;
  await nextTurn();
  const sentDuringPersistence = send.mock.calls.length;
  finishSave.resolve();
  await Promise.all([first, second, third]);

  expect(sentDuringDelivery).toBe(1);
  expect(sentDuringPersistence).toBe(1);
  expect(completed).toEqual(["first", "second", "third"]);
  expect(send.mock.calls).toEqual(
    ["111111", "222222", "333333"].map((code) => ["email", destination.value, code]),
  );
  expect(await getChallenge()).toMatchObject({ codeHash: "otp:333333" });
});

it("allows other destinations and purposes to finish while a send is pending", async () => {
  const { challenges, send, request } = fixture();
  const sending = Promise.withResolvers<void>();
  const finishSend = Promise.withResolvers<void>();
  send.mockImplementationOnce(async () => {
    sending.resolve();
    await finishSend.promise;
  });
  const otherDestination = { ...destination, value: "other@example.test" };
  const otherPurpose = { ...destination, purpose: "guest" } as const;
  const first = request(destination);
  await sending.promise;
  const second = request(otherDestination);
  const third = request(otherPurpose);
  await nextTurn();
  const independentChallenges = await Promise.all(
    [otherDestination, otherPurpose].map(({ kind, value, purpose }) =>
      challenges.get(kind, value, purpose),
    ),
  );
  finishSend.resolve();
  await Promise.all([first, second, third]);

  expect(independentChallenges).toEqual([
    expect.objectContaining(otherDestination),
    expect.objectContaining(otherPurpose),
  ]);
});

it("rejects an invalid prepared challenge before delivery", async () => {
  const { otp, send, request, getChallenge } = fixture();
  vi.spyOn(otp, "hash").mockResolvedValueOnce("");

  await expect(request(destination)).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
  expect(await getChallenge()).toBeNull();
});

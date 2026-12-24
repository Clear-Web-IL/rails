export type OtpIssueResult = Readonly<{
  status: 202 | 404 | 429;
  code?: string;
  reveal?: string;
}>;

export interface OtpDelivery {
  issue(input: {
    identifier: string;
    channel: "sms" | "email";
    key: string;
    now: number;
  }): OtpIssueResult;
}

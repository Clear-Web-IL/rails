export interface IOtpService {
  generateCode(): string;
  hash(code: string): Promise<string>;
  verify(code: string, codeHash: string): Promise<boolean>;
}

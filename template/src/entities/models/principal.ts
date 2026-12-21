export type Role = "customer" | "worker" | "administrator";

export type Principal = Readonly<{
  id: string;
  role: Role;
  workerIds: readonly string[];
}>;

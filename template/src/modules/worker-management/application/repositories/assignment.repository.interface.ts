export interface AssignmentRepository {
  forIdentity(identityId: string): Promise<readonly string[]>;
  assign(identityId: string, workerId: string): Promise<void>;
}

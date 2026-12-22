export interface AssignmentRepository {
  forIdentity(identityId: string): Promise<readonly string[]>;
}

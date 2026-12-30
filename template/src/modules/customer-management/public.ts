export type { CustomerProfile } from "@/src/modules/customer-management/entities/profile";
export { namedProfile } from "@/src/modules/customer-management/entities/profile";
export {
  canListProfiles,
  canReadOwnProfile,
  canReadProfile,
} from "@/src/modules/customer-management/entities/access";
export type {
  CustomerRepository,
  CustomerUpdate,
  CustomerUsage,
} from "@/src/modules/customer-management/application/repositories/customer.repository.interface";

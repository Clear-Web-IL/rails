import { createModule } from "@evyweb/ioctopus";
import { getOwnProfile, getProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";
import { getOwnProfileController, getProfileController } from "@/src/modules/customer-management/interface-adapters/get-profile.controller";
import { listProfilesController } from "@/src/modules/customer-management/interface-adapters/list-profiles.controller";
import { updateProfileController } from "@/src/modules/customer-management/interface-adapters/update-profile.controller";

export type CustomerRegistry = {
  customers: CustomerRepository;
  getOwnProfile: ReturnType<typeof getOwnProfile>;
  getProfile: ReturnType<typeof getProfile>;
  listProfiles: ReturnType<typeof listProfiles>;
  updateProfile: ReturnType<typeof updateProfile>;
  getOwnProfileController: ReturnType<typeof getOwnProfileController>;
  getProfileController: ReturnType<typeof getProfileController>;
  listProfilesController: ReturnType<typeof listProfilesController>;
  updateProfileController: ReturnType<typeof updateProfileController>;
};

export function customerManagementModule(customers: CustomerRepository) {
  const module = createModule<CustomerRegistry>();
  module.bind("customers").toValue(customers);
  module
    .bind("getOwnProfile")
    .toHigherOrderFunction(getOwnProfile, ["customers"]);
  module.bind("getProfile").toHigherOrderFunction(getProfile, ["customers"]);
  module
    .bind("listProfiles")
    .toHigherOrderFunction(listProfiles, ["customers"]);
  module
    .bind("updateProfile")
    .toHigherOrderFunction(updateProfile, ["customers"]);
  module
    .bind("getOwnProfileController")
    .toHigherOrderFunction(getOwnProfileController, ["getOwnProfile"]);
  module
    .bind("getProfileController")
    .toHigherOrderFunction(getProfileController, ["getProfile"]);
  module
    .bind("listProfilesController")
    .toHigherOrderFunction(listProfilesController, ["listProfiles"]);
  module
    .bind("updateProfileController")
    .toHigherOrderFunction(updateProfileController, ["updateProfile"]);
  return module;
}

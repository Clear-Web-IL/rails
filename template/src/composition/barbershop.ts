import { localTokens, seededIdentities } from "../modules/authentication/infrastructure/seed";
import { seededProfiles } from "../modules/customer-management/infrastructure/seed";
import { seededServices } from "../modules/service-management/infrastructure/seed";
import {
  seededAssignments,
  seededWorkers,
} from "../modules/worker-management/infrastructure/seed";

export { localTokens };

export const barbershop = {
  timeZone: "Asia/Jerusalem",
  services: seededServices,
  workers: seededWorkers,
  profiles: seededProfiles,
  identities: seededIdentities.map((entry) => ({
    token: entry.token,
    principal: {
      id: entry.identity.id,
      role: entry.identity.role,
      workerIds: seededAssignments[entry.identity.id] ?? [],
    },
  })),
};

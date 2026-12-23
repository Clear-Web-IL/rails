import { localTokens, seededIdentities } from "@/src/modules/authentication/infrastructure/seed";
import { seededProfiles } from "@/src/modules/customer-management/infrastructure/seed";
import { seededServices } from "@/src/modules/service-management/infrastructure/seed";
import {
  seededAssignments,
  seededWorkers,
} from "@/src/modules/worker-management/infrastructure/seed";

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

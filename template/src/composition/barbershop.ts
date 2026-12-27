import { seededIdentities } from "@/src/modules/authentication/infrastructure/seed";
import { seededProfiles } from "@/src/modules/customer-management/infrastructure/seed";
import { seededServices } from "@/src/modules/service-management/infrastructure/seed";
import {
  seededAssignments,
  seededWorkers,
} from "@/src/modules/worker-management/infrastructure/seed";

export const barbershop = {
  timeZone: "Asia/Jerusalem",
  services: seededServices,
  workers: seededWorkers,
  profiles: seededProfiles,
  identities: seededIdentities.map((entry) => ({
    email: entry.email,
    password: entry.password,
    principal: {
      id: entry.identity.id,
      role: entry.identity.role,
      workerIds: seededAssignments[entry.identity.id] ?? [],
    },
  })),
};

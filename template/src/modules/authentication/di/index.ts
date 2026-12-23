import { createModule } from "@evyweb/ioctopus";
import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
import { identifyCallerController } from "@/src/modules/authentication/interface-adapters/identify-caller.controller";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";

export type AuthenticationRegistry = {
  identity: IdentityRepository;
  identify: ReturnType<typeof identifyCaller>;
  identifyIdentityController: ReturnType<typeof identifyCallerController>;
};

export function authenticationModule(identity: IdentityRepository) {
  const module = createModule<AuthenticationRegistry>();
  module.bind("identity").toValue(identity);
  module.bind("identify").toHigherOrderFunction(identifyCaller, ["identity"]);
  module
    .bind("identifyIdentityController")
    .toHigherOrderFunction(identifyCallerController, ["identify"]);
  return module;
}

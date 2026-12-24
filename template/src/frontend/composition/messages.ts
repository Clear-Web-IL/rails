import authenticationEn from "../features/authentication/messages/en.json";
import authenticationHe from "../features/authentication/messages/he.json";
import appointmentEn from "../features/appointment-management/messages/en.json";
import appointmentHe from "../features/appointment-management/messages/he.json";
import customerEn from "../features/customer-management/messages/en.json";
import customerHe from "../features/customer-management/messages/he.json";
import serviceEn from "../features/service-management/messages/en.json";
import serviceHe from "../features/service-management/messages/he.json";
import workerEn from "../features/worker-management/messages/en.json";
import workerHe from "../features/worker-management/messages/he.json";

export const featureMessages = {
  en: {
    ...authenticationEn,
    ...appointmentEn,
    ...customerEn,
    ...serviceEn,
    ...workerEn,
  },
  he: {
    ...authenticationHe,
    ...appointmentHe,
    ...customerHe,
    ...serviceHe,
    ...workerHe,
  },
};

import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import type { CatalogRepository } from "../src/application/repositories/catalog.repository.interface";
import type { BookAppointment } from "../src/application/use-cases/appointments/book-appointment.use-case";
import type { ListAvailability } from "../src/application/use-cases/appointments/list-availability.use-case";
import type { bookAppointmentController } from "../src/interface-adapters/controllers/appointments/book-appointment.controller";
import type { listAvailabilityController } from "../src/interface-adapters/controllers/appointments/list-availability.controller";

export type Registry = {
  repository: AppointmentsRepository;
  catalog: CatalogRepository;
  book: BookAppointment;
  availability: ListAvailability;
  controller: ReturnType<typeof bookAppointmentController>;
  availabilityController: ReturnType<typeof listAvailabilityController>;
};

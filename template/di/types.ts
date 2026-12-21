import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import type { CatalogRepository } from "../src/application/repositories/catalog.repository.interface";
import type { BookAppointment } from "../src/application/use-cases/appointments/book-appointment.use-case";
import type {
  CancelAppointment,
  Clock,
} from "../src/application/use-cases/appointments/cancel-appointment.use-case";
import type { ListAvailability } from "../src/application/use-cases/appointments/list-availability.use-case";
import type { RescheduleAppointment } from "../src/application/use-cases/appointments/reschedule-appointment.use-case";
import type { bookAppointmentController } from "../src/interface-adapters/controllers/appointments/book-appointment.controller";
import type { cancelAppointmentController } from "../src/interface-adapters/controllers/appointments/cancel-appointment.controller";
import type { listAvailabilityController } from "../src/interface-adapters/controllers/appointments/list-availability.controller";
import type { rescheduleAppointmentController } from "../src/interface-adapters/controllers/appointments/reschedule-appointment.controller";

export type Registry = {
  repository: AppointmentsRepository;
  catalog: CatalogRepository;
  clock: Clock;
  book: BookAppointment;
  availability: ListAvailability;
  cancel: CancelAppointment;
  reschedule: RescheduleAppointment;
  controller: ReturnType<typeof bookAppointmentController>;
  availabilityController: ReturnType<typeof listAvailabilityController>;
  cancelController: ReturnType<typeof cancelAppointmentController>;
  rescheduleController: ReturnType<typeof rescheduleAppointmentController>;
};

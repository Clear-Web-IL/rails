import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import type { BookAppointment } from "../src/application/use-cases/appointments/book-appointment.use-case";
import type { bookAppointmentController } from "../src/interface-adapters/controllers/appointments/book-appointment.controller";

export type Registry = {
  repository: AppointmentsRepository;
  book: BookAppointment;
  controller: ReturnType<typeof bookAppointmentController>;
};

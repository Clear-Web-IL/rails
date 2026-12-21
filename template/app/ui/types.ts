export type Role = "customer" | "worker" | "administrator";

export type Principal = {
  id: string;
  role: Role;
  workerIds: string[];
};

export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
};

export type Hours = {
  weekday: number;
  startMinute: number;
  endMinute: number;
};

export type Worker = {
  id: string;
  name: string;
  hours: Hours[];
};

export type Appointment = {
  id: string;
  workerId: string;
  serviceId: string;
  ownerId: string | null;
  status: "booked" | "cancelled";
  start: string;
  end: string;
};

export type Slot = {
  start: string;
  end: string;
};

export type Appointment = {
  id: string;
  workerId: string;
  serviceId: string;
  ownerId: string | null;
  ownerName?: string | null;
  status: "booked" | "cancelled";
  start: string;
  end: string;
};

export type Slot = {
  start: string;
  end: string;
};

export type CapabilitySettings = {
  bookingEnabled: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  workerMode: "single" | "multiple";
  guestBookingEnabled: boolean;
  guestRetentionDays: number;
};

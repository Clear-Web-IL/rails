export type Hours = {
  weekday: number;
  startMinute: number;
  endMinute: number;
};

export type Worker = {
  id: string;
  name: string;
  names?: { en: string; he: string };
  hours: Hours[];
  phone?: string;
  image?: string;
  bio?: string;
};

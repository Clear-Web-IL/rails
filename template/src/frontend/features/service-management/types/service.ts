export type Service = {
  id: string;
  name: string;
  names?: { en: string; he: string };
  durationMinutes: number;
  price?: number;
  image?: string;
  description?: string;
};

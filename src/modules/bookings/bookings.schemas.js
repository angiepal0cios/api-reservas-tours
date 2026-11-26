import { z } from 'zod';

export const bookingIdParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const createBookingSchema = z.object({
  tourId: z.number().int().positive(),
  tourDate: z.iso.date('Usa el formato AAAA-MM-DD'),
  people: z.number().int().min(1).max(20),
});

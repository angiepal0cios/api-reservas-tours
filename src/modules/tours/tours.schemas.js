import { z } from 'zod';

export const tourIdParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const listToursQuery = z
  .object({
    location: z.string().trim().min(1).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  // Reto extra: el mínimo no puede ser mayor que el máximo (solo se compara si vienen los dos).
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice no puede ser mayor que maxPrice', path: ['minPrice'] },
  );

const tourFields = {
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(2000).optional(),
  location: z.string().trim().min(2).max(100),
  price: z.number().positive(),
  durationHours: z.number().positive().max(240),
  capacity: z.number().int().positive().max(500),
  imageUrl: z.url().optional(),
};

export const createTourSchema = z.object(tourFields);

export const updateTourSchema = z
  .object(tourFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Envía al menos un campo para actualizar' });

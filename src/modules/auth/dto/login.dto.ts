import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(1, 'Пароль обязателен'),
});

export type LoginDto = z.infer<typeof loginSchema>;

import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Имя должно содержать минимум 2 символа')
    .max(150, 'Имя слишком длинное'),
  birthDate: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: 'Дата рождения должна быть валидной ISO-строкой',
    })
    .transform((value) => new Date(value)),
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z
    .string()
    .min(8, 'Пароль должен содержать минимум 8 символов')
    .max(72, 'Пароль слишком длинный'),
  role: z.enum(['admin', 'user']).optional(),
});

export type RegisterDto = z.infer<typeof registerSchema>;

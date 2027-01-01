import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Enter a valid email address');

export const signupPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Include at least one uppercase letter (A–Z)')
  .regex(/[a-z]/, 'Include at least one lowercase letter (a–z)')
  .regex(/[0-9]/, 'Include at least one number (0–9)')
  .refine((val) => !/[()^]/.test(val), 'Password cannot contain ^, (, or ) characters')
  .refine(
    (val) => /[^A-Za-z0-9()^]/.test(val),
    'Include at least one special character (excluding ^, (, ))',
  );

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: emailSchema,
  password: signupPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

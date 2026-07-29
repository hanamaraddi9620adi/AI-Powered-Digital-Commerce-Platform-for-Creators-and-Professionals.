import { z } from 'zod'

/** Normalise before validating so "  Foo@Bar.com " and "foo@bar.com" collide. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'))

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be under 128 characters')

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tell us your name')
    .max(80, 'That name is too long'),
  email: emailSchema,
  password: passwordSchema,
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
})

export const currencySchema = z.enum(['INR', 'USD'])
export const intervalSchema = z.enum(['MONTHLY', 'YEARLY'])

/** Field-level errors keyed by input name, ready to render next to each input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.')
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}

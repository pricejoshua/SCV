import { z } from 'zod'

/**
 * Optional email: blank/whitespace-only input (e.g. a cleared text field) is treated as
 * "no email" (null) instead of failing email validation.
 */
export const optionalEmailSchema = (message = 'Valid email required') =>
  z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() || null : value),
    z.string().email(message).nullish()
  )

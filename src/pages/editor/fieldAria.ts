import { errorId } from '../../lib/points'
import type { ValidationError } from '../../lib/points'

export function titleAria(error: ValidationError | undefined) {
  return {
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? errorId(null, 'title') : undefined,
  }
}
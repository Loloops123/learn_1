export class AppError extends Error {
  code: string
  meta?: Record<string, unknown>
  
  constructor(code:string, message:string, meta: Record<string, unknown> = {}) {
    super(message)
    this.name = "AppError"
    this.code = code
    this.meta = meta
    Error.captureStackTrace?.(this, AppError)
  }
}

export function toSafeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err
  }
  
  const msg = err instanceof Error ? err.message : 'Unexpected error'
  
  return new AppError("UNEXPECTED", msg)
}
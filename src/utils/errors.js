export class AppError extends Error {
  constructor(code, message, meta = {}) {
    super(message)
    this.name = "AppError"
    this.code = code
    this.meta = meta
    Error.captureStackTrace?.(this, AppError)
  }
}

export function toSafeError(err) {
  if (err instanceof AppError) {
    return err
  }
  
  return new AppError("UNEXPECTED", err?.message || "Unexpected error")
}
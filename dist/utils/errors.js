export class AppError extends Error {
    code;
    meta;
    constructor(code, message, meta = {}) {
        super(message);
        this.name = "AppError";
        this.code = code;
        this.meta = meta;
        Error.captureStackTrace?.(this, AppError);
    }
}
export function toSafeError(err) {
    if (err instanceof AppError) {
        return err;
    }
    const msg = err instanceof Error ? err.message : 'Unexpected error';
    return new AppError("UNEXPECTED", msg);
}
//# sourceMappingURL=errors.js.map
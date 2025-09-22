import { AppError } from '../utils/errors.js'

export interface User {
  id: number
  name: string
}

const delay = (ms: number) => new Promise<void>((res) => setTimeout(res, ms))

const TIMEOUT_MS = Number(process.env.TIMEOUT_MS ?? "250")

export function getConfiguredTimeoutMs(): number {
  return TIMEOUT_MS;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new AppError("TIMEOUT", "Operation timed out", { ms })), ms)
  );
  
  return Promise.race([
    promise,
    timeoutPromise
  ])
}

const FAKE_DB = new Map<number, User>([
  [1, {id: 1, name: "John"}],
  [2, {id: 2, name: "Jane"}],
])

export async function getUserAsync(id: number): Promise<User> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(
      "INVALID_ID",
      "User id must be positive integer",
      { id }
    )
  }
  
  return withTimeout(
    (async () => {
      await delay(200);
      const user = FAKE_DB.get(id);
      
      if (!user) {
        throw new AppError("NOT_FOUND", `User ${id} not found`, { id });
      }
      
      return user;
    })(),
    TIMEOUT_MS
  );
}
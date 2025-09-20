import { AppError } from '../utils/errors.js'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

const TIMEOUT_MS = Number(process.env.TIMEOUT_MS ?? "250")

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new AppError("TIMEOUT", `Operation timed out`, { ms })),
        ms
      )
    ),
  ]);
}

const FAKE_DB = new Map([
  [1, {id: 1, name: "John"}],
  [2, {id: 2, name: "Jane"}],
])

export async function getUserAsync(id) {
  console.log(id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(
      "INVALID_ID",
      "User id must be positive integer",
      { id }
    )
  }
  
  return withTimeout(
    (async () => {
      // имитация I/O дольше таймаута приведёт к TIMEOUT
      await delay(200);
      
      const user = FAKE_DB.get(id);
      if (!user) {
        // объяснение: бизнес-ошибка «не найдено» не маскируется
        throw new AppError("NOT_FOUND", `User ${id} not found`, { id });
      }
      return user;
    })(),
    TIMEOUT_MS
  );
}
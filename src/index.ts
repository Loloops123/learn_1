import { createApp } from './app/app.js'
import { getConfiguredTimeoutMs } from './services/userService.js'
import { greet } from './utils/greeter.js'

const user = process.env.USER ?? process.env.USERNAME ?? "developer";
const salutation = process.env.GREETING ?? "Hello";

console.log(greet(user, salutation));

const port = Number(process.env.PORT ?? "3000");
const host = process.env.HOST ?? "127.0.0.1";
const app = createApp()

console.log(`Configured TIMEOUT_MS=${getConfiguredTimeoutMs()} ms`);

await new Promise<void>
(
  (resolve) => app.listen(port, host, () => resolve())
);
console.log(`Express server listening on http://${host}:${port}`);
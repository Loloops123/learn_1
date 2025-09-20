import { startServer } from './http/server.js';
import { greet } from './utils/greeter.js';
const user = process.env.USER ?? process.env.USERNAME ?? "developer";
const salutation = process.env.GREETING ?? "Hello";
console.log(greet(user, salutation));
const port = Number(process.env.PORT ?? "3000");
const host = process.env.HOST ?? "127.0.0.1";
await startServer(port, host);
console.log(`HTTP server listening on http://${host}:${port}`);
//# sourceMappingURL=index.js.map
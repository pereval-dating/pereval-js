import {
  Client,
  type Transport,
  type Middleware,
  type Logger,
} from "pereval-dating";
const transport: Transport = (request) => fetch(request);
const identify: Middleware = (next) => (request) => {
  request.headers.set("X-Client-Name", "example");
  return next(request);
};
const logger: Logger = ({ level, method, status, durationMs }) =>
  console.log(level, method, status, durationMs);
export function createClient(key: string) {
  return new Client(key, { transport, middleware: [identify], logger });
}

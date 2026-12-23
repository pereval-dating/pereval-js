import axios from "axios";
import { Agent } from "undici";
import pino from "pino";
import winston from "winston";
import {
  Client,
  axiosTransport,
  undiciTransport,
  pinoLogger,
  winstonLogger,
  type Middleware,
  type Logger,
} from "pereval-dating";
const middleware: Middleware = (next) => (req) => next(req);
const logger: Logger = pinoLogger(pino());
new Client("test", {
  transport: axiosTransport(axios.create()),
  logger,
  middleware: [middleware],
});
new Client("test", {
  transport: undiciTransport(new Agent()),
  logger: winstonLogger(winston.createLogger()),
});

const membershipPatch: import("pereval-dating").MemberPatch = {
  consent: { network: false },
  height_cm: null,
  share_read_receipts: false,
};

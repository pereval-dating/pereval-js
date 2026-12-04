import { Readable } from "node:stream";
import type { Logger, Transport, LogEntry } from "./index.js";

export interface AxiosClient {
  request(options: {
    url: string;
    method: string;
    headers: Record<string, string>;
    data?: Buffer;
    signal: AbortSignal;
    maxRedirects: number;
    responseType: "stream";
    validateStatus: (status: number) => boolean;
    transformRequest: (data: unknown) => unknown;
    transformResponse: (data: unknown) => unknown;
    adapter: "http";
  }): Promise<{
    status: number;
    headers: Record<string, unknown>;
    data: Readable;
  }>;
}

/** Use an existing Axios instance and its interceptors, agent and proxy settings. */
export function axiosTransport(client: AxiosClient): Transport {
  return async (request) => {
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });
    const res = await client.request({
      url: request.url,
      method: request.method,
      headers,
      data: request.body ? Buffer.from(await request.arrayBuffer()) : undefined,
      signal: request.signal,
      maxRedirects: 0,
      responseType: "stream",
      adapter: "http",
      validateStatus: () => true,
      transformRequest: (value) => value,
      transformResponse: (value) => value,
    });
    const out = new Headers();
    const empty = [204, 205, 304].includes(res.status);
    try {
      for (const [name, value] of Object.entries(res.headers)) {
        if (Array.isArray(value)) {
          for (const item of value) out.append(name, String(item));
        } else if (typeof value === "string" || typeof value === "number")
          out.set(name, String(value));
      }
      if (empty) res.data.resume();
      return new Response(
        empty ? null : (Readable.toWeb(res.data) as ReadableStream<Uint8Array>),
        { status: res.status, headers: out },
      );
    } catch (error) {
      res.data.destroy();
      throw error;
    }
  };
}

/** Node fetch accepts an Undici dispatcher, including an existing Agent or Pool. */
export function undiciTransport(dispatcher: {
  dispatch: (...args: never[]) => unknown;
}): Transport {
  return (request) =>
    fetch(request, { dispatcher, redirect: "manual" } as RequestInit);
}

interface PinoLike {
  info(entry: Omit<LogEntry, "level">, message: string): unknown;
  warn(entry: Omit<LogEntry, "level">, message: string): unknown;
  error(entry: Omit<LogEntry, "level">, message: string): unknown;
}
interface WinstonLike {
  log(level: string, message: string, entry: Omit<LogEntry, "level">): unknown;
}
export function pinoLogger(logger: PinoLike): Logger {
  return ({ level, ...entry }) => {
    logger[level === "warning" ? "warn" : level](entry, "Pereval HTTP");
  };
}
export function winstonLogger(logger: WinstonLike): Logger {
  return ({ level, ...entry }) => {
    logger.log(level === "warning" ? "warn" : level, "Pereval HTTP", entry);
  };
}

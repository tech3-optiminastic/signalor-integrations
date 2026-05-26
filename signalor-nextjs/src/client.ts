/**
 * Tiny fetch wrapper for Signalor's public API.
 *
 * Edge-runtime safe: uses global ``fetch`` only. No Node built-ins.
 */
import type { SignalorConfig } from "./config";

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

export async function publicApi<T>(
  config: SignalorConfig,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = `${config.apiBase}/api/v1/public${path}`;
  const init: RequestInit = {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    signal: options.signal,
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, init);
  if (!response.ok) {
    const detail = await safeText(response);
    throw new SignalorApiError(
      `Signalor ${options.method ?? "GET"} ${path} failed (${response.status})`,
      response.status,
      detail,
    );
  }
  return (await response.json()) as T;
}

async function safeText(response: Response): Promise<string> {
  try {
    return (await response.text()).slice(0, 500);
  } catch {
    return "";
  }
}

export class SignalorApiError extends Error {
  status: number;
  detail: string;
  constructor(message: string, status: number, detail: string) {
    super(message);
    this.name = "SignalorApiError";
    this.status = status;
    this.detail = detail;
  }
}

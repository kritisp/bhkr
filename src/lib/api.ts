import { z } from "zod";

const TOKEN_STORAGE_KEY = "javashipped_staff_token";
const AUTH_CHANGE_EVENT = "javashipped-auth-change";

const errorBodySchema = z.object({
  error: z.string().min(1),
});

const envSchema = z.object({
  VITE_API_URL: z.string().optional(),
});

function readApiBaseUrl(): string {
  const parsed = envSchema.safeParse(import.meta.env);
  const raw = parsed.success ? parsed.data.VITE_API_URL : undefined;
  if (raw === undefined || raw === "") {
    return "";
  }
  return raw.replace(/\/+$/u, "");
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function notifyAuthChange(): void {
  try {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    /* ignore outside browser environments */
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    /* ignore storage write errors */
  }
  notifyAuthChange();
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* ignore storage removal errors */
  }
  notifyAuthChange();
}

export function subscribeAuthChange(listener: () => void): () => void {
  window.addEventListener(AUTH_CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, listener);
  };
}

export type ApiRequestBody =
  | { email: string; password: string }
  | { email: string }
  | { token: string; password: string }
  | {
      customerName: string;
      mobile: string;
      drinkId: string;
      size: string;
      quantity: number;
      deliveryAddress: string;
    }
  | { nextStatus: string }
  | { mobile: string };

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: ApiRequestBody;
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: ApiRequestOptions = {},
): Promise<T> {
  const baseUrl = readApiBaseUrl();
  const headers = new Headers();

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.auth === true) {
    const token = getStoredToken();
    if (token !== null && token !== "") {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const init: RequestInit = {
    method: options.method ?? "GET",
    headers,
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${baseUrl}${path}`, init);
  const text = await response.text();
  const parsedJson: unknown = text === "" ? null : JSON.parse(text);
  if (!response.ok) {
    const parsedError = errorBodySchema.safeParse(parsedJson);
    const message = parsedError.success
      ? parsedError.data.error
      : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return schema.parse(parsedJson);
}

export async function apiDelete(path: string, body: ApiRequestBody): Promise<void> {
  const baseUrl = readApiBaseUrl();
  const headers = new Headers();
  headers.set("Content-Type", "application/json");

  const response = await fetch(`${baseUrl}${path}`, {
    method: "DELETE",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    const parsed = text === "" ? null : errorBodySchema.safeParse(JSON.parse(text));
    const message =
      parsed !== null && parsed.success
        ? parsed.data.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
}

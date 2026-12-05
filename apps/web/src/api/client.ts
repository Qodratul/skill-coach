import { AccessTokenSchema, ApiEnvelopeSchema, ApiErrorSchema } from "@skill-coach/shared";
import { session } from "./session";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error("VITE_API_URL belum diatur untuk production.");
}

if (configuredApiUrl) {
  let apiUrl: URL;
  try {
    apiUrl = new URL(configuredApiUrl);
  } catch {
    throw new Error("VITE_API_URL harus berupa URL lengkap yang diawali https://.");
  }
  if (apiUrl.protocol !== "http:" && apiUrl.protocol !== "https:") {
    throw new Error("VITE_API_URL harus menggunakan HTTP atau HTTPS.");
  }
  if (import.meta.env.PROD && apiUrl.protocol !== "https:") {
    throw new Error("VITE_API_URL wajib menggunakan HTTPS di production.");
  }
}

const BASE_URL = (configuredApiUrl || "http://localhost:3000").replace(/\/+$/, "");
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown, public meta?: unknown) { super(message); this.name = "ApiError"; }
}
type Parser<T> = { parse(value: unknown): T };
type Options = RequestInit & { auth?: boolean };
const stale = () => new DOMException("Session changed", "AbortError");
let refreshing: { generation: number; promise: Promise<void> } | undefined;

export function accessTokenNeedsRefresh() {
  const token = session.accessToken;
  if (!token) return session.hasSession;
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return true;
    const payload = JSON.parse(
      atob(encodedPayload.replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: unknown };
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now() + 60_000;
  } catch {
    return true;
  }
}

export async function refreshSession(options: { clearOnAuthFailure?: boolean } = {}): Promise<void> {
  const generation = session.generation;
  if (refreshing?.generation === generation) return refreshing.promise;
  const promise = (async () => {
    try {
      const tokens = await apiFetch("/auth/refresh", AccessTokenSchema, {
        method: "POST",
        auth: false,
        credentials: "include",
      });
      if (generation !== session.generation) throw stale();
      session.rotate(tokens);
    } catch (error) {
      if (
        options.clearOnAuthFailure !== false &&
        generation === session.generation &&
        error instanceof ApiError &&
        [401, 403].includes(error.status)
      ) {
        session.replace(null);
      }
      throw error;
    }
  })();
  refreshing = { generation, promise };
  try { await promise; } finally { if (refreshing?.promise === promise) refreshing = undefined; }
}
export async function apiFetch<T>(path: string, schema: Parser<T>, options: Options = {}): Promise<T> {
  const { auth = true, ...init } = options;
  const generation = session.generation;
  const ensureCurrent = () => { init.signal?.throwIfAborted(); if (auth && generation !== session.generation) throw stale(); };
  ensureCurrent();
  if (auth && !session.accessToken && session.hasSession) await refreshSession();
  ensureCurrent();
  const send = () => {
    const headers = new Headers(init.headers);
    if (typeof init.body === "string" && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (auth && session.accessToken) headers.set("Authorization", `Bearer ${session.accessToken}`);
    if (!auth) headers.delete("Authorization");
    return fetch(`${BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers,
    });
  };
  const usedToken = session.accessToken;
  let response = await send();
  ensureCurrent();
  if (auth && response.status === 401 && session.hasSession) {
    if (session.accessToken === usedToken) await refreshSession();
    ensureCurrent();
    response = await send();
    ensureCurrent();
  }
  const text = await response.text();
  ensureCurrent();
  let payload: unknown;
  try { payload = text ? JSON.parse(text) : undefined; }
  catch { throw new ApiError(response.status, "INVALID_RESPONSE", "API mengembalikan respons non-JSON."); }
  if (!response.ok) {
    const parsed = ApiErrorSchema.safeParse(payload);
    if (parsed.success) throw new ApiError(response.status, parsed.data.error.code, parsed.data.error.message, parsed.data.error.details, parsed.data.meta);
    throw new ApiError(response.status, "HTTP_ERROR", response.statusText);
  }
  try {
    if (response.status === 204) return schema.parse(undefined);
    return schema.parse(ApiEnvelopeSchema.parse(payload).data);
  } catch (error) { throw new ApiError(response.status, "INVALID_RESPONSE", "Respons API tidak sesuai kontrak.", error); }
}
export const queryRetry = (count: number, error: Error) => error.name !== "AbortError" && !(error instanceof ApiError && (error.status < 500 || error.code === "INVALID_RESPONSE")) && count < 2;

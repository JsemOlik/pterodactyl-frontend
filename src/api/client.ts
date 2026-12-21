/**
 * Fetch wrapper for the panel API.
 *
 * The SPA is served same-site as the backend and authenticates with the
 * session cookie. Every request carries the cookie (`credentials: "include"`)
 * and echoes the `XSRF-TOKEN` cookie back in the `X-XSRF-TOKEN` header.
 * A 401 means the session is gone, so we send the user to `/login`.
 * A 403 marked `X-Two-Factor-Required` means the panel wants two-factor
 * authentication first, so we send them to set it up.
 */

export const XSRF_COOKIE = "XSRF-TOKEN";
export const XSRF_HEADER = "X-XSRF-TOKEN";
export const LOGIN_PATH = "/login";
export const TWO_FACTOR_HEADER = "X-Two-Factor-Required";
export const TWO_FACTOR_SETUP_PATH = "/account/security";

/** Field-keyed validation messages, as returned with a 422. */
export type ValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
	readonly status: number;
	readonly errors: ValidationErrors;
	readonly body: unknown;

	constructor(status: number, message: string, body: unknown = null) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.body = body;
		this.errors = isValidationBody(body) ? body.errors : {};
	}

	get isValidation(): boolean {
		return this.status === 422;
	}

	get isUnauthenticated(): boolean {
		return this.status === 401;
	}

	/** First message for a field, handy for inline form errors. */
	fieldError(field: string): string | undefined {
		return this.errors[field]?.[0];
	}
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError;
}

function isValidationBody(
	body: unknown,
): body is { message: string; errors: ValidationErrors } {
	return (
		typeof body === "object" &&
		body !== null &&
		"errors" in body &&
		typeof (body as { errors: unknown }).errors === "object" &&
		(body as { errors: unknown }).errors !== null
	);
}

export function readCookie(name: string): string | undefined {
	if (typeof document === "undefined") return undefined;
	for (const part of document.cookie.split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) return decodeURIComponent(rest.join("="));
	}
	return undefined;
}

/** Called on 401. Swappable so tests and the router can observe it. */
let onUnauthenticated = (): void => {
	if (typeof window === "undefined") return;
	if (window.location.pathname === LOGIN_PATH) return;
	const redirect = window.location.pathname + window.location.search;
	window.location.assign(
		`${LOGIN_PATH}?redirect=${encodeURIComponent(redirect)}`,
	);
};

export function setUnauthenticatedHandler(handler: () => void): void {
	onUnauthenticated = handler;
}

/** Called when an admin starts requiring two-factor while someone is using the panel. A full load picks the rule up. */
let onTwoFactorRequired = (): void => {
	if (typeof window === "undefined") return;
	if (window.location.pathname === TWO_FACTOR_SETUP_PATH) return;
	window.location.assign(TWO_FACTOR_SETUP_PATH);
};

export function setTwoFactorRequiredHandler(handler: () => void): void {
	onTwoFactorRequired = handler;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Low-level fetch with the session conventions applied. Returns the raw
 * Response; used directly by the generated hey-api client.
 */
export async function sessionFetch(
	input: RequestInfo | URL,
	init: RequestInit = {},
	{ redirectOnUnauthenticated = true } = {},
): Promise<Response> {
	const source = input instanceof Request ? input : undefined;
	const method = (init.method ?? source?.method ?? "GET").toUpperCase();
	const headers = new Headers(init.headers ?? source?.headers);
	if (!headers.has("Accept")) headers.set("Accept", "application/json");
	headers.set("X-Requested-With", "XMLHttpRequest");

	const token = readCookie(XSRF_COOKIE);
	if (token && !SAFE_METHODS.has(method)) {
		headers.set(XSRF_HEADER, token);
	}

	const response = await fetch(input, {
		...init,
		headers,
		credentials: "include",
	});

	if (response.status === 401 && redirectOnUnauthenticated) onUnauthenticated();
	if (response.status === 403 && response.headers.has(TWO_FACTOR_HEADER))
		onTwoFactorRequired();
	return response;
}

export interface ApiRequestInit extends Omit<RequestInit, "body"> {
	/** Serialised as JSON unless it is FormData, a Blob or a string. */
	body?: unknown;
	/** Appended to the URL as a query string; undefined values are skipped. */
	query?: Record<string, string | number | boolean | undefined | null>;
	/** Set false when a 401 is an expected answer, like a route guard checking for a session. */
	redirectOnUnauthenticated?: boolean;
}

export const API_BASE = "/api/v1";

function buildUrl(path: string, query?: ApiRequestInit["query"]): string {
	const base = path.startsWith("/api") || /^https?:/.test(path) ? "" : API_BASE;
	const url = `${base}${path}`;
	if (!query) return url;
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value !== undefined && value !== null) params.set(key, String(value));
	}
	const qs = params.toString();
	return qs ? `${url}?${qs}` : url;
}

async function parseBody(response: Response): Promise<unknown> {
	if (response.status === 204) return null;
	const text = await response.text();
	if (!text) return null;
	const type = response.headers.get("Content-Type") ?? "";
	if (type.includes("json")) {
		try {
			return JSON.parse(text);
		} catch {
			return text;
		}
	}
	return text;
}

function messageFrom(body: unknown, response: Response): string {
	if (typeof body === "object" && body !== null && "message" in body) {
		const message = (body as { message: unknown }).message;
		if (typeof message === "string" && message) return message;
	}
	return response.statusText || `Request failed with status ${response.status}`;
}

/** JSON request helper. Resolves with the parsed body or throws ApiError. */
export async function api<T = unknown>(
	path: string,
	{
		body,
		query,
		headers: initHeaders,
		redirectOnUnauthenticated,
		...init
	}: ApiRequestInit = {},
): Promise<T> {
	const headers = new Headers(initHeaders);
	let payload: BodyInit | undefined;

	if (body !== undefined) {
		if (
			body instanceof FormData ||
			body instanceof Blob ||
			typeof body === "string"
		) {
			payload = body;
		} else {
			payload = JSON.stringify(body);
			headers.set("Content-Type", "application/json");
		}
	}

	const response = await sessionFetch(
		buildUrl(path, query),
		{ ...init, headers, body: payload },
		{ redirectOnUnauthenticated },
	);
	const data = await parseBody(response);

	if (!response.ok) {
		throw new ApiError(response.status, messageFrom(data, response), data);
	}
	return data as T;
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	ApiError,
	api,
	sessionFetch,
	setTwoFactorRequiredHandler,
	setUnauthenticatedHandler,
	TWO_FACTOR_HEADER,
	XSRF_HEADER,
} from "./client";

function jsonResponse(status: number, body: unknown): Response {
	return new Response(body === null ? null : JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

/** Rebuild the last fetch call as a Request (relative URLs need a base). */
function lastRequest(fetchMock: ReturnType<typeof vi.fn>): Request {
	const call = fetchMock.mock.calls.at(-1);
	if (!call) throw new Error("fetch was not called");
	const [input, init] = call as [string, RequestInit];
	const request = new Request(new URL(input, "http://localhost"), init);
	// Request drops `credentials` in Node, so keep what the caller asked for.
	Object.defineProperty(request, "credentials", { value: init.credentials });
	return request;
}

describe("api client", () => {
	let fetchMock: ReturnType<typeof vi.fn>;
	const unauthenticated = vi.fn();

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
		setUnauthenticatedHandler(unauthenticated);
		// biome-ignore lint/suspicious/noDocumentCookie: the client reads document.cookie.
		document.cookie = "XSRF-TOKEN=abc%3D123; path=/";
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		unauthenticated.mockReset();
		// biome-ignore lint/suspicious/noDocumentCookie: the client reads document.cookie.
		document.cookie =
			"XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
	});

	it("sends the decoded XSRF cookie on unsafe requests with credentials", async () => {
		fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

		await api("/servers", { method: "POST", body: { name: "lobby" } });

		const request = lastRequest(fetchMock);
		expect(request.url).toMatch(/\/api\/v1\/servers$/);
		expect(request.credentials).toBe("include");
		expect(request.headers.get(XSRF_HEADER)).toBe("abc=123");
		expect(request.headers.get("Content-Type")).toBe("application/json");
		expect(await request.text()).toBe('{"name":"lobby"}');
	});

	it("does not send the XSRF header on GET", async () => {
		fetchMock.mockResolvedValue(jsonResponse(200, []));

		await api("/servers", { query: { page: 2, filter: undefined } });

		const request = lastRequest(fetchMock);
		expect(request.url).toMatch(/\/api\/v1\/servers\?page=2$/);
		expect(request.headers.get(XSRF_HEADER)).toBeNull();
		expect(request.headers.get("Accept")).toBe("application/json");
	});

	it("calls the unauthenticated handler on 401 and throws", async () => {
		fetchMock.mockResolvedValue(
			jsonResponse(401, { message: "Unauthenticated." }),
		);

		await expect(api("/account")).rejects.toMatchObject({
			status: 401,
			message: "Unauthenticated.",
		});
		expect(unauthenticated).toHaveBeenCalledOnce();
	});

	it("lets a caller expect a 401 without redirecting", async () => {
		fetchMock.mockResolvedValue(
			jsonResponse(401, { message: "Unauthenticated." }),
		);

		await expect(
			api("/account", { redirectOnUnauthenticated: false }),
		).rejects.toMatchObject({ status: 401 });
		expect(unauthenticated).not.toHaveBeenCalled();
	});

	it("does not call the unauthenticated handler on other errors", async () => {
		fetchMock.mockResolvedValue(jsonResponse(403, { message: "Forbidden" }));
		await expect(sessionFetch("/api/v1/admin")).resolves.toHaveProperty(
			"status",
			403,
		);
		expect(unauthenticated).not.toHaveBeenCalled();
	});

	it("asks for two-factor setup only on a 403 marked for it", async () => {
		const required = vi.fn();
		setTwoFactorRequiredHandler(required);
		fetchMock.mockResolvedValueOnce(
			jsonResponse(403, { message: "Forbidden" }),
		);
		await sessionFetch("/api/v1/servers");
		expect(required).not.toHaveBeenCalled();
		const marked = jsonResponse(403, { message: "Required" });
		marked.headers.set(TWO_FACTOR_HEADER, "1");
		fetchMock.mockResolvedValueOnce(marked);
		await sessionFetch("/api/v1/servers");
		expect(required).toHaveBeenCalledOnce();
		expect(unauthenticated).not.toHaveBeenCalled();
	});

	it("exposes 422 validation errors on ApiError", async () => {
		fetchMock.mockResolvedValue(
			jsonResponse(422, {
				message: "The email field is required.",
				errors: { email: ["The email field is required."] },
			}),
		);

		const error = await api("/auth/login", { method: "POST", body: {} }).catch(
			(e: unknown) => e,
		);

		expect(error).toBeInstanceOf(ApiError);
		const apiError = error as ApiError;
		expect(apiError.isValidation).toBe(true);
		expect(apiError.message).toBe("The email field is required.");
		expect(apiError.fieldError("email")).toBe("The email field is required.");
		expect(apiError.fieldError("password")).toBeUndefined();
	});

	it("resolves null for 204 responses", async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
		await expect(api("/auth/logout", { method: "POST" })).resolves.toBeNull();
	});
});

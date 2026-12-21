import type { QueryClient } from "@tanstack/react-query";
import { ApiError, api, isApiError } from "./client";
import {
	getAccountOptions,
	getAccountQueryKey,
} from "./generated/@tanstack/react-query.gen";
import { client } from "./generated/client.gen";
import type { AccountResource } from "./generated/types.gen";

// Generated calls throw the parsed body by default. Wrap it in ApiError so
// forms and toasts handle generated and hand-written calls the same way.
client.interceptors.error.use((error, response) => {
	if (!response || isApiError(error)) return error;
	const message =
		typeof error === "object" &&
		error !== null &&
		"message" in error &&
		typeof error.message === "string"
			? error.message
			: response.statusText || `Request failed with status ${response.status}`;
	return new ApiError(response.status, message, error);
});

export const accountQuery = () => getAccountOptions();
export const accountQueryKey = () => getAccountQueryKey();

/**
 * The signed-in account, or null when there is no session. For route guards:
 * a 401 here is an answer, not a reason to redirect, so it skips the global
 * handler. `fresh` asks the server even when the account is cached.
 */
export async function fetchAccount(
	queryClient: QueryClient,
	{ fresh = false } = {},
): Promise<AccountResource | null> {
	const options = {
		queryKey: accountQueryKey(),
		queryFn: () =>
			api<AccountResource>("/account", { redirectOnUnauthenticated: false }),
	};
	try {
		return fresh
			? await queryClient.fetchQuery({ ...options, staleTime: 0 })
			: await queryClient.ensureQueryData(options);
	} catch (error) {
		if (isApiError(error) && error.isUnauthenticated) return null;
		throw error;
	}
}

export function setAccount(
	queryClient: QueryClient,
	account: AccountResource,
): void {
	queryClient.setQueryData(accountQueryKey(), account);
}

/** Whether the panel wants two-factor set up first. Until then, only the account pages work. */
export function mustSetUpTwoFactor(
	account: Pick<AccountResource, "two_factor_required" | "two_factor_enabled">,
): boolean {
	return account.two_factor_required && !account.two_factor_enabled;
}

/** Forget everything cached for the previous user. */
export function clearSession(queryClient: QueryClient): void {
	queryClient.clear();
}

/** Pages that are reachable without a session. A 401 there is expected. */
export const GUEST_PATHS = ["/login", "/password/"];

export function isGuestPath(pathname: string): boolean {
	return GUEST_PATHS.some((path) =>
		path.endsWith("/") ? pathname.startsWith(path) : pathname === path,
	);
}

/** Only same-site paths, so `?redirect=` can't send users to another site. */
export function safeRedirect(target: unknown): string {
	if (typeof target !== "string") return "/";
	if (!target.startsWith("/") || target.startsWith("//")) return "/";
	if (isGuestPath(target.split("?")[0] ?? "")) return "/";
	return target;
}

import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "#/components/ui/toaster";
import { isApiError } from "./client";

export function createQueryClient(): QueryClient {
	return new QueryClient({
		mutationCache: new MutationCache({
			onError: (error) => {
				// Validation errors are shown next to their fields, and a 401
				// already sends the user to the login page.
				if (
					isApiError(error) &&
					(error.isValidation || error.isUnauthenticated)
				) {
					return;
				}
				toast.error(error.message);
			},
		}),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				refetchOnWindowFocus: false,
				retry: (failureCount, error) => {
					// Client errors will not fix themselves on retry.
					if (isApiError(error) && error.status < 500) return false;
					return failureCount < 2;
				},
			},
			mutations: { retry: false },
		},
	});
}

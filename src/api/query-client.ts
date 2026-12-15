import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "./client";

export function createQueryClient(): QueryClient {
	return new QueryClient({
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

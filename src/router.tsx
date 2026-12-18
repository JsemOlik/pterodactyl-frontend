import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setUnauthenticatedHandler } from "./api/client";
import { createQueryClient } from "./api/query-client";
import { clearSession, isGuestPath } from "./api/session";
import { NotFound, RouteError } from "./components/shell/route-states";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const queryClient = createQueryClient();

	const router = createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultViewTransition: true,
		defaultPreload: "intent",
		// Let TanStack Query own data freshness.
		defaultPreloadStaleTime: 0,
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: NotFound,
		Wrap: ({ children }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		),
	});

	// The session ended (signed out elsewhere, expired, password changed on
	// another device): drop cached data and ask the user to sign in again.
	setUnauthenticatedHandler(() => {
		const { pathname, href } = router.state.location;
		if (isGuestPath(pathname)) return;
		clearSession(queryClient);
		void router.navigate({ to: "/login", search: { redirect: href } });
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}

import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { PanelTitle } from "#/api/use-panel-name";
import { NotFound, RouteError } from "#/components/shell/route-states";
import { Toaster } from "#/components/ui/toaster";
import { TooltipProvider } from "#/components/ui/tooltip";

export interface RouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootComponent,
	errorComponent: RouteError,
	notFoundComponent: NotFound,
});

function RootComponent() {
	return (
		<TooltipProvider>
			<PanelTitle />
			<Outlet />
			<Toaster />
			{/* Stripped from production builds by @tanstack/devtools-vite. */}
			<TanStackDevtools
				config={{ position: "bottom-right" }}
				plugins={[
					{
						name: "TanStack Router",
						render: <TanStackRouterDevtoolsPanel />,
					},
					{
						name: "TanStack Query",
						render: <ReactQueryDevtoolsPanel />,
					},
				]}
			/>
		</TooltipProvider>
	);
}

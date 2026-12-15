import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSidebar, MobileNav } from "#/components/shell/app-sidebar";
import { CommandPalette } from "#/components/shell/command-palette";
import { ShellProvider } from "#/components/shell/shell-state";
import { TopBar } from "#/components/shell/top-bar";

// Phase 1 adds a `beforeLoad` here that ensures the `me` query and redirects
// to /login when there is no session.
export const Route = createFileRoute("/_app")({
	component: AppLayout,
});

function AppLayout() {
	return (
		<ShellProvider>
			<div className="flex min-h-dvh">
				<AppSidebar />
				<MobileNav />
				<div className="flex min-w-0 flex-1 flex-col">
					<TopBar />
					<main id="main" className="flex flex-1 flex-col">
						<Outlet />
					</main>
				</div>
			</div>
			<CommandPalette />
		</ShellProvider>
	);
}

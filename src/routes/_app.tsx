import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { TWO_FACTOR_SETUP_PATH } from "#/api/client";
import { fetchAccount, mustSetUpTwoFactor } from "#/api/session";
import { AppSidebar, MobileNav } from "#/components/shell/app-sidebar";
import { CommandPalette } from "#/components/shell/command-palette";
import { ShellProvider } from "#/components/shell/shell-state";
import { TopBar } from "#/components/shell/top-bar";
import { UploadsProvider } from "#/components/uploads/uploads-provider";

export const Route = createFileRoute("/_app")({
	beforeLoad: async ({ context, location }) => {
		const account = await fetchAccount(context.queryClient);
		if (!account) {
			throw redirect({ to: "/login", search: { redirect: location.href } });
		}
		if (
			mustSetUpTwoFactor(account) &&
			!/^\/account(\/|$)/.test(location.pathname)
		) {
			throw redirect({ to: TWO_FACTOR_SETUP_PATH });
		}
		return { account };
	},
	component: AppLayout,
});

function AppLayout() {
	return (
		<UploadsProvider>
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
		</UploadsProvider>
	);
}

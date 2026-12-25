import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { TWO_FACTOR_SETUP_PATH } from "#/api/client";
import { fetchAccount, mustSetUpTwoFactor } from "#/api/session";
import { useAccount } from "#/api/use-account";
import { AppSidebar, MobileNav } from "#/components/shell/app-sidebar";
import { CommandPalette } from "#/components/shell/command-palette";
import { ImpersonationBanner } from "#/components/shell/impersonation-banner";
import { ShellProvider } from "#/components/shell/shell-state";
import { TopBar } from "#/components/shell/top-bar";
import { UploadsProvider } from "#/components/uploads/uploads-provider";
import { onUserSwitch } from "#/lib/user-switch";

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
	const impersonating = Boolean(useAccount().impersonation);
	// Another tab started or stopped impersonating, so what's shown here belongs to the previous user.
	useEffect(() => onUserSwitch(() => window.location.assign("/")), []);
	useEffect(() => {
		document.documentElement.toggleAttribute(
			"data-impersonating",
			impersonating,
		);
		return () => document.documentElement.removeAttribute("data-impersonating");
	}, [impersonating]);
	return (
		<UploadsProvider>
			<ShellProvider>
				<ImpersonationBanner />
				<div className="flex min-h-[calc(100dvh-var(--banner))]">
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

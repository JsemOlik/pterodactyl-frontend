import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { fetchAccount } from "#/api/session";
import { GuestLayout } from "#/components/shell/guest-layout";

export const Route = createFileRoute("/_guest")({
	// Already signed in: there is nothing to do on these pages. Asks the
	// server, since a cached account may belong to a session that just ended.
	beforeLoad: async ({ context }) => {
		if (await fetchAccount(context.queryClient, { fresh: true })) {
			throw redirect({ to: "/" });
		}
	},
	component: () => (
		<GuestLayout>
			<Outlet />
		</GuestLayout>
	),
});

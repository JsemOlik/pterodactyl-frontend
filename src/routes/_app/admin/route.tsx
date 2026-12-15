import { createFileRoute, redirect } from "@tanstack/react-router";

// The backend enforces this too; the redirect just avoids showing a page
// whose requests would all be refused.
export const Route = createFileRoute("/_app/admin")({
	beforeLoad: ({ context }) => {
		if (!context.account.root_admin) throw redirect({ to: "/" });
	},
});

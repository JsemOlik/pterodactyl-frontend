import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { logoutMutation } from "./generated/@tanstack/react-query.gen";
import { clearSession } from "./session";

export function useSignOut() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const logout = useMutation({
		...logoutMutation(),
		onSettled: async () => {
			// Leave the page first so nothing re-requests the account mid-way.
			await navigate({ to: "/login", search: {} });
			clearSession(queryClient);
		},
	});

	return () => logout.mutate({});
}

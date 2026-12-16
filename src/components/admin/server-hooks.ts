import {
	keepPreviousData,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
	getServerQueryKey,
	listEggsOptions,
	listServersQueryKey,
	listUsersOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import type { UpdatedServer } from "#/api/generated/types.gen";
import type { Pickable } from "#/components/admin/pick-one";
import { toast } from "#/components/ui/toaster";

const FIRST_PAGE = 50;

/** Users matching `search`, for the owner picker. */
export function useUserChoices(search: string | undefined) {
	const { data } = useQuery({
		...listUsersOptions({ query: { search, per_page: FIRST_PAGE } }),
		placeholderData: keepPreviousData,
	});
	return data
		? {
				total: data.total,
				data: data.data.map(
					(user): Pickable => ({
						id: user.id,
						label: user.username,
						detail: user.email,
					}),
				),
			}
		: undefined;
}

/** Eggs matching `search`, for the egg picker. */
export function useEggChoices(search: string | undefined) {
	const { data } = useQuery({
		...listEggsOptions({ query: { search, per_page: FIRST_PAGE } }),
		placeholderData: keepPreviousData,
	});
	return data
		? {
				total: data.total,
				data: data.data.map(
					(egg): Pickable => ({
						id: egg.id,
						label: egg.name,
						detail: egg.description ?? undefined,
					}),
				),
			}
		: undefined;
}

/** Stores the server an edit returned, and says whether Wings got the change. */
export function useSavedServer() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	return async ({ server, wings_synced }: UpdatedServer) => {
		queryClient.setQueryData(
			getServerQueryKey({ path: { server: server.id } }),
			server,
		);
		await queryClient.invalidateQueries({ queryKey: listServersQueryKey() });
		if (wings_synced) toast.success(t("admin.server.saved"));
		else toast.warning(t("admin.server.savedWingsDown"));
	};
}

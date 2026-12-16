import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useMemo } from "react";
import {
	getMyServerOptions,
	getMyServerQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";

const route = getRouteApi("/_app/server/$server");

/** The server whose pages are shown; the layout's loader has fetched it. */
export function useMyServer() {
	const { server } = route.useParams();
	return useSuspenseQuery(getMyServerOptions({ path: { server } })).data;
}

/** The query key the pages read the server by. */
export function useMyServerKey() {
	const { server } = route.useParams();
	return useMemo(() => getMyServerQueryKey({ path: { server } }), [server]);
}

/** Stores a server an action returned, under the key the pages read it by. */
export function useStoreMyServer() {
	const key = useMyServerKey();
	const queryClient = useQueryClient();
	return (saved: MyServer) => queryClient.setQueryData(key, saved);
}

/** The address players connect to. */
export const addressOf = (server: Pick<MyServer, "allocation">) =>
	`${server.allocation.ip_alias ?? server.allocation.ip}:${server.allocation.port}`;

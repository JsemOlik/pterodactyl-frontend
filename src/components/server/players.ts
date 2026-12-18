import { useQuery } from "@tanstack/react-query";
import { getMyServerPlayersOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";

/** Whether the panel can count players for this server. */
export function reportsPlayers(
	server: Pick<MyServer, "capabilities">,
): boolean {
	return server.capabilities.includes("players");
}

/**
 * How many players are on a Minecraft server, refreshed every 20 seconds while `running`. Undefined for other
 * games, while it loads, or when the server doesn't answer.
 */
export function usePlayers(
	server: Pick<MyServer, "uuid" | "capabilities">,
	running: boolean,
) {
	const enabled = running && reportsPlayers(server);
	const { data } = useQuery({
		...getMyServerPlayersOptions({ path: { server: server.uuid } }),
		enabled,
		refetchInterval: 20_000,
		retry: false,
	});
	return enabled ? data : undefined;
}

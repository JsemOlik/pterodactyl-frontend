import type { Connection } from "#/api/generated/types.gen";
/** These engines share the user:password@host:port/database URI layout. */
export function connectionUri(scheme: "postgresql" | "mysql" | "redis") {
	return ({ username, host, port, database }: Connection, password: string) => {
		const address =
			host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
		return `${scheme}://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${address}:${port}/${encodeURIComponent(database)}`;
	};
}

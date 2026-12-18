import type { Connection } from "#/api/generated/types.gen";
export function postgresUri(
	{ username, host, port, database }: Connection,
	password: string,
) {
	const address =
		host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
	return `postgresql://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${address}:${port}/${encodeURIComponent(database)}`;
}

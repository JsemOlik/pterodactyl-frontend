import type { ServerDatabase } from "#/api/generated/types.gen";

/** Where to connect, as `host:port`. */
export const endpoint = (database: ServerDatabase) =>
	`${database.host.address}:${database.host.port}`;

/** A JDBC URL with the credentials in it, for apps like Minecraft plugins that take one. */
export const jdbcUrl = (database: ServerDatabase, password: string) =>
	`jdbc:mysql://${encodeURIComponent(database.username)}:${encodeURIComponent(
		password,
	)}@${endpoint(database)}/${encodeURIComponent(database.name)}`;

/** Letters, digits, `-` and `_`, as the panel allows in a database name. */
export const isValidName = (name: string) => /^[A-Za-z0-9_-]+$/.test(name);

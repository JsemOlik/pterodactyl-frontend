import type { Connection, DatabaseEngine } from "#/api/generated/types.gen";
import { postgresUri } from "./postgres";

export const engines = {
	postgresql: { name: "PostgreSQL", uri: postgresUri },
} satisfies Record<
	DatabaseEngine,
	{
		name: string;
		uri: (connection: Connection, password: string) => string;
	}
>;

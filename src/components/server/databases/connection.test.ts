import { describe, expect, it } from "vitest";
import type { ServerDatabase } from "#/api/generated/types.gen";
import { endpoint, isValidName, jdbcUrl } from "./connection";

const database: ServerDatabase = {
	id: 1,
	name: "s3_world",
	username: "u3_abc",
	remote: "%",
	host: { address: "db.example.com", port: 3306 },
	created_at: "2026-12-17T12:00:00Z",
};

describe("database connections", () => {
	it("joins the host and port", () => {
		expect(endpoint(database)).toBe("db.example.com:3306");
	});

	it("builds a JDBC URL with the credentials encoded", () => {
		expect(jdbcUrl(database, "p@ss/word")).toBe(
			"jdbc:mysql://u3_abc:p%40ss%2Fword@db.example.com:3306/s3_world",
		);
	});

	it("checks names", () => {
		expect(isValidName("world_data-1")).toBe(true);
		expect(isValidName("bad name")).toBe(false);
		expect(isValidName("semi;colon")).toBe(false);
		expect(isValidName("")).toBe(false);
	});
});

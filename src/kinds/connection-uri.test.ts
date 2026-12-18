import { expect, it } from "vitest";
import { engines } from "./engines";

it("escapes credentials and brackets IPv6 hosts in PostgreSQL URIs", () => {
	const connection = {
		host: "2001:db8::1",
		port: 5544,
		database: "project/db",
		username: "a@b",
	};
	expect(engines.postgresql.uri(connection, "p:/?#")).toBe(
		"postgresql://a%40b:p%3A%2F%3F%23@[2001:db8::1]:5544/project%2Fdb",
	);
	expect(
		engines.postgresql.uri({ ...connection, host: "db.example.com" }, "secret"),
	).toContain("@db.example.com:5544/");
});

it.each([
	["mariadb", "app", "app", "mysql://app:p%40ss@[::1]:25432/app"],
	["redis", "default", "0", "redis://default:p%40ss@[::1]:25432/0"],
] as const)("formats a %s connection URI", (engine, username, database, expected) => {
	expect(
		engines[engine].uri(
			{ host: "::1", port: 25432, username, database },
			"p@ss",
		),
	).toBe(expected);
});

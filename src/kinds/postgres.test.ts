import { expect, it } from "vitest";
import { postgresUri } from "./postgres";

it("escapes credentials and brackets IPv6 hosts in PostgreSQL URIs", () => {
	const connection = {
		host: "2001:db8::1",
		port: 5544,
		database: "project/db",
		username: "a@b",
	};
	expect(postgresUri(connection, "p:/?#")).toBe(
		"postgresql://a%40b:p%3A%2F%3F%23@[2001:db8::1]:5544/project%2Fdb",
	);
	expect(
		postgresUri({ ...connection, host: "db.example.com" }, "secret"),
	).toContain("@db.example.com:5544/");
});

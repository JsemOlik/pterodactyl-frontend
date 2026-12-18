import { expect, it } from "vitest";
import { defaultEggIcon } from "./engines";

it("previews only a recognized database engine's default logo", () => {
	expect(defaultEggIcon("database", ["managed_postgres"])).toBe("postgresql");
	expect(defaultEggIcon("game", ["managed_postgres"])).toBeNull();
	expect(defaultEggIcon("database", ["managed_mariadb"])).toBe("mariadb");
	expect(defaultEggIcon("database", ["managed_redis"])).toBe("redis");
	expect(
		defaultEggIcon("database", ["managed_redis", "managed_mariadb"]),
	).toBeNull();
	expect(defaultEggIcon("database", ["custom"])).toBeNull();
});

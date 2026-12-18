import { expect, it } from "vitest";
import { defaultEggIcon } from "./engines";

it("previews only a recognized database engine's default logo", () => {
	expect(defaultEggIcon("database", ["managed_postgres"])).toBe("postgresql");
	expect(defaultEggIcon("game", ["managed_postgres"])).toBeNull();
	expect(defaultEggIcon("database", ["custom"])).toBeNull();
});

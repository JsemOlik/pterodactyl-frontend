import { describe, expect, it } from "vitest";
import { isWorldArchive, uploadName, worldNameFor } from "./worlds";

describe("worlds", () => {
	it("names a world after its archive", () => {
		expect(worldNameFor("My Map.zip", [])).toBe("My Map");
		expect(worldNameFor("world.tar.gz", ["World", "world 2"])).toBe("world 3");
		expect(worldNameFor("Světový/Map_nether.zip", [])).toBe("SvetovyMap");
		expect(worldNameFor("世界.zip", ["world"])).toBe("world 2");
		expect(worldNameFor("..zip", [])).toBe("world");
	});

	it("keeps an upload's extension", () => {
		expect(uploadName("a.b.tar.gz", "x1")).toBe("a.b-x1.tar.gz");
		expect(uploadName("map.ZIP", "x1")).toBe("map-x1.ZIP");
		expect(isWorldArchive("map.rar")).toBe(false);
	});
});

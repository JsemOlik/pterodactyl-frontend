import { describe, expect, it } from "vitest";
import { gameIcon } from "./game-icons";

const icon = (egg: string, features?: string[]) => {
	const url = gameIcon(egg, features);
	return url ? url.split("/").pop()?.split(/[.?]/)[0] : null;
};

describe("gameIcon", () => {
	it("recognises the eggs the panel ships", () => {
		expect(icon("Paper")).toBe("minecraft");
		expect(icon("Vanilla Minecraft")).toBe("minecraft");
		expect(icon("Forge Minecraft")).toBe("minecraft");
		expect(icon("Sponge (SpongeVanilla)")).toBe("minecraft");
		expect(icon("Bungeecord")).toBe("minecraft");
		expect(icon("Counter-Strike: Global Offensive")).toBe("cs2");
		expect(icon("Rust")).toBe("rust");
		expect(icon("Ark: Survival Evolved")).toBe("ark");
		expect(icon("Garrys Mod")).toBe("gmod");
		expect(icon("Insurgency")).toBe("insurgency");
		expect(icon("Team Fortress 2")).toBe("tf2");
		expect(icon("Mumble Server")).toBe("mumble");
		expect(icon("Teamspeak3 Server")).toBe("teamspeak");
	});

	it("recognises common community eggs", () => {
		expect(icon("Counter-Strike 2")).toBe("cs2");
		expect(icon("CS2")).toBe("cs2");
		expect(icon("Purpur")).toBe("minecraft");
		expect(icon("Velocity")).toBe("minecraft");
		expect(icon("Fabric")).toBe("minecraft");
	});

	it("falls back to the eula feature for oddly named Minecraft eggs", () => {
		expect(icon("My Modpack", ["eula", "java_version"])).toBe("minecraft");
	});

	it("leaves unknown games and custom Source games alone", () => {
		expect(icon("Custom Source Engine Game")).toBeNull();
		expect(icon("Terraria")).toBeNull();
		expect(icon("Trustworthy Bot")).toBeNull();
		expect(icon("Arkanoid")).toBeNull();
	});
});

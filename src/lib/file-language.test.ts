import { describe, expect, it } from "vitest";
import { type LanguageInfo, languageFor } from "./file-language";

const languages: LanguageInfo[] = [
	{ id: "ini", extensions: [".ini", ".properties", ".gitconfig"] },
	{ id: "yaml", extensions: [".yaml", ".yml"] },
	{ id: "json", extensions: [".json"] },
	{ id: "shell", extensions: [".sh", ".bash"] },
	{ id: "dockerfile", extensions: [".dockerfile"], filenames: ["Dockerfile"] },
];

describe("languageFor", () => {
	it("matches by extension, ignoring case", () => {
		expect(languageFor("bukkit.ini", languages)).toBe("ini");
		expect(languageFor("config.YML", languages)).toBe("yaml");
		expect(languageFor("start.sh", languages)).toBe("shell");
	});

	it("matches whole file names", () => {
		expect(languageFor("Dockerfile", languages)).toBe("dockerfile");
	});

	it("maps files Monaco doesn't know to the closest language", () => {
		expect(languageFor("server.properties", languages)).toBe("properties");
		expect(languageFor("Cargo.toml", languages)).toBe("ini");
		expect(languageFor(".env", languages)).toBe("ini");
		expect(languageFor("pack.mcmeta", languages)).toBe("json");
	});

	it("falls back to plain text", () => {
		expect(languageFor("latest.log", languages)).toBe("plaintext");
		expect(languageFor("eula", languages)).toBe("plaintext");
		expect(languageFor("", languages)).toBe("plaintext");
		expect(languageFor("archive.xyz", languages)).toBe("plaintext");
	});
});

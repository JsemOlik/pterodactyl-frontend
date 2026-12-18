import { describe, expect, it } from "vitest";
import { gravatarHash, gravatarUrl, initials } from "./gravatar";

describe("gravatar", () => {
	it("hashes the trimmed, lowercased email with SHA-256", async () => {
		// Gravatar's documented example address.
		expect(await gravatarHash("  MyEmailAddress@example.com ")).toBe(
			"84059b07d4be67b806386c0aad8070a23f18836bbaae342275dc0a83414c32ee",
		);
	});

	it("asks Gravatar for a 404 when there's no image, at double size", () => {
		expect(gravatarUrl("abc", 28)).toBe(
			"https://gravatar.com/avatar/abc?s=56&d=404",
		);
	});

	it("takes initials from names and usernames", () => {
		expect(initials("Ada Lovelace")).toBe("AL");
		expect(initials("steve")).toBe("ST");
		expect(initials("  ")).toBe("");
	});
});

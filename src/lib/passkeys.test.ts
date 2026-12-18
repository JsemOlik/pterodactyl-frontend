import { describe, expect, it } from "vitest";
import { withoutNulls } from "./passkeys";

describe("withoutNulls", () => {
	it("drops null options at any depth and keeps everything else", () => {
		expect(
			withoutNulls({
				challenge: "abc",
				hints: null,
				authenticatorSelection: {
					residentKey: "required",
					authenticatorAttachment: null,
				},
				excludeCredentials: [{ id: "x", transports: null }],
				timeout: 0,
				userVerification: false,
			}),
		).toEqual({
			challenge: "abc",
			authenticatorSelection: { residentKey: "required" },
			excludeCredentials: [{ id: "x" }],
			timeout: 0,
			userVerification: false,
		});
	});
});

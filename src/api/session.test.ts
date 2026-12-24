import { describe, expect, it } from "vitest";
import { isGuestPath, safeRedirect } from "./session";

describe("safeRedirect", () => {
	it("keeps same-site paths", () => {
		expect(safeRedirect("/account/security?tab=1")).toBe(
			"/account/security?tab=1",
		);
		// Signing in from an invite goes back to it.
		expect(safeRedirect("/invite/abc")).toBe("/invite/abc");
	});

	it("refuses other sites and odd values", () => {
		expect(safeRedirect("https://evil.example")).toBe("/");
		expect(safeRedirect("//evil.example/path")).toBe("/");
		expect(safeRedirect(undefined)).toBe("/");
		expect(safeRedirect(42)).toBe("/");
	});

	it("does not loop back to a guest page", () => {
		expect(safeRedirect("/login")).toBe("/");
		expect(safeRedirect("/password/forgot")).toBe("/");
	});
});

describe("isGuestPath", () => {
	it("matches the auth pages only", () => {
		expect(isGuestPath("/login")).toBe(true);
		expect(isGuestPath("/password/reset/abc")).toBe(true);
		expect(isGuestPath("/account")).toBe(false);
		expect(isGuestPath("/login-history")).toBe(false);
	});
});

import { describe, expect, it } from "vitest";
import { adminAccess } from "./use-admin-access";

describe("adminAccess", () => {
	it("lets root admins do everything", () => {
		const access = adminAccess({ root_admin: true, admin: {} });
		expect(access.any).toBe(true);
		expect(access.can("root", "write")).toBe(true);
		expect(access.can("nodes", "write")).toBe(true);
	});

	it("follows a role's levels, and keeps root areas to root admins", () => {
		const access = adminAccess({
			root_admin: false,
			admin: { nodes: "read", users: "write" },
		});
		expect(access.any).toBe(true);
		expect(access.can("nodes")).toBe(true);
		expect(access.can("nodes", "write")).toBe(false);
		expect(access.can("users", "write")).toBe(true);
		expect(access.can("settings")).toBe(false);
		expect(access.can("root")).toBe(false);
	});

	it("gives users without roles nothing", () => {
		const access = adminAccess({ root_admin: false, admin: null });
		expect(access.any).toBe(false);
		expect(access.can("servers")).toBe(false);
	});
});

import { describe, expect, it } from "vitest";
import { eventKey } from "./activity";

describe("eventKey", () => {
	it("maps backend event names to translation keys", () => {
		expect(eventKey("auth:success")).toBe("authSuccess");
		expect(eventKey("user:account.email-changed")).toBe(
			"userAccountEmailChanged",
		);
		expect(eventKey("user:two-factor.create")).toBe("userTwoFactorCreate");
	});

	it("returns null for events without a sentence", () => {
		expect(eventKey("server:power.start")).toBeNull();
	});
});

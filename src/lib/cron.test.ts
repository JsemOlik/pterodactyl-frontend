import { describe, expect, it } from "vitest";
import { CRON_PRESETS, cronExpression, cronPreset } from "./cron";

describe("cron", () => {
	it("writes the five fields on one line", () => {
		expect(cronExpression(CRON_PRESETS.weekly)).toBe("0 4 * * 0");
		expect(
			cronExpression({
				minute: " 30 ",
				hour: "",
				day_of_month: "*",
				month: "*",
				day_of_week: "1-5",
			}),
		).toBe("30 * * * 1-5");
	});

	it("recognises presets, and nothing else", () => {
		expect(cronPreset({ ...CRON_PRESETS.daily })).toBe("daily");
		expect(cronPreset({ ...CRON_PRESETS.daily, hour: "5" })).toBeNull();
	});
});

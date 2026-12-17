import type { Cron } from "#/api/generated/types.gen";

export const CRON_FIELDS = [
	"minute",
	"hour",
	"day_of_month",
	"month",
	"day_of_week",
] as const satisfies readonly (keyof Cron)[];

/** Common timetables, offered as shortcuts above the five fields. */
export const CRON_PRESETS = {
	everyFiveMinutes: cron("*/5", "*", "*", "*", "*"),
	hourly: cron("0", "*", "*", "*", "*"),
	everySixHours: cron("0", "*/6", "*", "*", "*"),
	daily: cron("0", "4", "*", "*", "*"),
	weekly: cron("0", "4", "*", "*", "0"),
	monthly: cron("0", "4", "1", "*", "*"),
} satisfies Record<string, Cron>;

export type CronPreset = keyof typeof CRON_PRESETS;

function cron(
	minute: string,
	hour: string,
	day_of_month: string,
	month: string,
	day_of_week: string,
): Cron {
	return { minute, hour, day_of_month, month, day_of_week };
}

/** The usual one-line form, like `0 4 * * *`. */
export function cronExpression(value: Cron): string {
	return CRON_FIELDS.map((field) => value[field].trim() || "*").join(" ");
}

/** The preset a timetable matches, if any. */
export function cronPreset(value: Cron): CronPreset | null {
	const expression = cronExpression(value);
	for (const [name, preset] of Object.entries(CRON_PRESETS)) {
		if (cronExpression(preset) === expression) return name as CronPreset;
	}
	return null;
}

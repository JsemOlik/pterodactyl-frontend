const MINUTES = {
	minutes: 1,
	hours: 60,
	days: 24 * 60,
	weeks: 7 * 24 * 60,
} as const;

export type InviteUnit = keyof typeof MINUTES;
export const INVITE_UNITS = Object.keys(MINUTES) as InviteUnit[];

/** Far over what the panel takes, so it answers with its own message. */
const TOO_MANY = 1_000_000;

/** What was typed as a whole number, or 0 when it isn't one the panel would take. */
export function wholeNumber(typed: string): number {
	const number = Math.round(Number(typed));
	return number > 0 ? Math.min(number, TOO_MANY) : 0;
}

/** "1.5" hours is 90 minutes. */
export function inMinutes(amount: string, unit: InviteUnit): number {
	return wholeNumber(String(Number(amount) * MINUTES[unit]));
}

/** The largest unit the time is a whole number of, to start editing from. */
export function splitMinutes(minutes: number): {
	amount: string;
	unit: InviteUnit;
} {
	const unit =
		(["days", "hours"] as const).find(
			(unit) => minutes % MINUTES[unit] === 0,
		) ?? "minutes";
	return { amount: String(minutes / MINUTES[unit]), unit };
}

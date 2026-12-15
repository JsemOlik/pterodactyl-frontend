/** A `page` search param: a whole number above 1, or nothing for page 1. */
export function pageParam(value: unknown): number | undefined {
	const page = Number(value);
	return Number.isInteger(page) && page > 1 ? page : undefined;
}

/** A non-empty, trimmed string search param, or nothing. */
export function textParam(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() !== ""
		? value.trim()
		: undefined;
}

/** A positive whole-number search param, like an ID, or nothing. */
export function idParam(value: unknown): number | undefined {
	const id = Number(value);
	return Number.isInteger(id) && id > 0 ? id : undefined;
}

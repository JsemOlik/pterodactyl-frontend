/** A size given in MiB, in the largest unit that keeps it at or above 1. */
export function formatMebibytes(mebibytes: number): string {
	if (mebibytes >= 1024 * 1024) return `${round(mebibytes / 1024 / 1024)} TiB`;
	if (mebibytes >= 1024) return `${round(mebibytes / 1024)} GiB`;
	return `${mebibytes} MiB`;
}

function round(value: number): string {
	return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Splits `text` around every `needle`, ignoring case. Odd parts are the matches. */
export function splitMatches(text: string, needle: string): string[] {
	const query = needle.trim();
	if (!query) return [text];
	const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return text.split(new RegExp(`(${escaped})`, "gi"));
}

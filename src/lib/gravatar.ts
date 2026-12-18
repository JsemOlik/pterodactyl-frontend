/**
 * Gravatar images, keyed by the SHA-256 of the trimmed, lowercased email. `d=404` makes Gravatar answer
 * 404 for emails without a profile, so the panel can show its own initials instead.
 */

const hashes = new Map<string, Promise<string | null>>();

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

async function sha256(text: string): Promise<string | null> {
	// Only in secure contexts (HTTPS or localhost).
	if (!globalThis.crypto?.subtle) return null;
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(text),
	);
	return Array.from(new Uint8Array(digest), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

/** The email's Gravatar hash, computed once per email. `null` when the browser can't hash here. */
export function gravatarHash(email: string): Promise<string | null> {
	const key = normalizeEmail(email);
	let hash = hashes.get(key);
	if (!hash) {
		hash = sha256(key);
		hashes.set(key, hash);
	}
	return hash;
}

/** The image for a hash, at `size` CSS pixels (doubled for sharp screens). */
export function gravatarUrl(hash: string, size: number): string {
	return `https://gravatar.com/avatar/${hash}?s=${size * 2}&d=404`;
}

/** Up to two letters from a name or username: "Ada Lovelace" → "AL", "steve" → "ST". */
export function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	const letters =
		parts.length > 1
			? parts.map((part) => part[0]).join("")
			: (parts[0] ?? "").slice(0, 2);
	return letters.slice(0, 2).toUpperCase();
}

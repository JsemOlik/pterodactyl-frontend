/**
 * Passkeys through the browser's own WebAuthn JSON helpers (Chrome 129+, Safari 18+, Firefox 119+), so the
 * panel's options go in and the browser's answer comes out as plain JSON.
 */

type JsonOptions = Record<string, unknown>;

interface WebAuthnJsonApi {
	parseCreationOptionsFromJSON(
		options: JsonOptions,
	): CredentialCreationOptions["publicKey"];
	parseRequestOptionsFromJSON(
		options: JsonOptions,
	): CredentialRequestOptions["publicKey"];
}

type JsonCredential = PublicKeyCredential & { toJSON(): unknown };

function api(): WebAuthnJsonApi | null {
	if (
		typeof window === "undefined" ||
		typeof PublicKeyCredential === "undefined"
	) {
		return null;
	}
	const candidate = PublicKeyCredential as unknown as Partial<WebAuthnJsonApi>;
	return typeof candidate.parseCreationOptionsFromJSON === "function" &&
		typeof candidate.parseRequestOptionsFromJSON === "function"
		? (candidate as WebAuthnJsonApi)
		: null;
}

/** Whether this browser can create and use passkeys here. */
export function passkeysSupported(): boolean {
	return api() !== null && window.isSecureContext;
}

/**
 * The panel leaves unset options as `null`; the browser's parser only accepts them missing.
 * Returns a copy without them, at any depth.
 */
export function withoutNulls(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(withoutNulls);
	if (value !== null && typeof value === "object") {
		return Object.fromEntries(
			Object.entries(value)
				.filter(([, entry]) => entry !== null)
				.map(([key, entry]) => [key, withoutNulls(entry)]),
		);
	}
	return value;
}

/** The user closed the prompt or it timed out: nothing to report. */
function cancelled(error: unknown): boolean {
	return (
		error instanceof DOMException &&
		(error.name === "NotAllowedError" || error.name === "AbortError")
	);
}

/** Creates a passkey from the panel's options. `null` when the user cancels. */
export async function createPasskey(
	options: JsonOptions,
): Promise<unknown | null> {
	const webauthn = api();
	if (!webauthn) throw new Error("Passkeys aren't supported in this browser.");
	try {
		const credential = (await navigator.credentials.create({
			publicKey: webauthn.parseCreationOptionsFromJSON(
				withoutNulls(options) as JsonOptions,
			),
		})) as JsonCredential | null;
		return credential ? credential.toJSON() : null;
	} catch (error) {
		if (cancelled(error)) return null;
		throw error;
	}
}

/** Asks for one of the site's passkeys, answering the panel's challenge. `null` when the user cancels. */
export async function requestPasskey(
	options: JsonOptions,
): Promise<unknown | null> {
	const webauthn = api();
	if (!webauthn) throw new Error("Passkeys aren't supported in this browser.");
	try {
		const credential = (await navigator.credentials.get({
			publicKey: webauthn.parseRequestOptionsFromJSON(
				withoutNulls(options) as JsonOptions,
			),
		})) as JsonCredential | null;
		return credential ? credential.toJSON() : null;
	} catch (error) {
		if (cancelled(error)) return null;
		throw error;
	}
}

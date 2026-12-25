const KEY = "panel.user-switch";

/** Tells the panel's other tabs that the session now belongs to someone else. */
export function announceUserSwitch(): void {
	try {
		localStorage.setItem(KEY, String(Date.now()));
	} catch {
		// Without storage, other tabs find out when they next load the account.
	}
}

/** Calls `onSwitch` when another tab starts or stops impersonating. Returns how to stop listening. */
export function onUserSwitch(onSwitch: () => void): () => void {
	const listen = (event: StorageEvent) => {
		if (event.key === KEY) onSwitch();
	};
	window.addEventListener("storage", listen);
	return () => window.removeEventListener("storage", listen);
}

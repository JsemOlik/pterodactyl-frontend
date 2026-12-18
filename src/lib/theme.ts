import { useCallback, useSyncExternalStore } from "react";

/** Classic is the official Pterodactyl panel's palette: a dark theme with its own colours. */
export type ThemePreference = "light" | "dark" | "classic" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "panel:theme";

export const THEMES: ThemePreference[] = ["light", "dark", "classic", "system"];

const media = () =>
	typeof window === "undefined"
		? null
		: window.matchMedia("(prefers-color-scheme: dark)");

function readPreference(): ThemePreference {
	try {
		const stored = localStorage.getItem(THEME_STORAGE_KEY);
		if (THEMES.includes(stored as ThemePreference)) {
			return stored as ThemePreference;
		}
	} catch {
		// Storage can be unavailable (privacy mode); fall back to the system.
	}
	return "system";
}

function resolve(preference: ThemePreference): ResolvedTheme {
	if (preference === "classic") return "dark";
	if (preference !== "system") return preference;
	return media()?.matches ? "dark" : "light";
}

function apply(preference: ThemePreference) {
	const root = document.documentElement;
	const resolved = resolve(preference);
	root.classList.toggle("dark", resolved === "dark");
	root.classList.toggle("classic", preference === "classic");
	root.style.colorScheme = resolved;
}

const listeners = new Set<() => void>();
let preference: ThemePreference =
	typeof window === "undefined" ? "system" : readPreference();

function emit() {
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	const mq = media();
	const onSystemChange = () => {
		if (preference === "system") {
			apply(preference);
			emit();
		}
	};
	const onStorage = (event: StorageEvent) => {
		if (event.key === THEME_STORAGE_KEY) {
			preference = readPreference();
			apply(preference);
			emit();
		}
	};
	mq?.addEventListener("change", onSystemChange);
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		mq?.removeEventListener("change", onSystemChange);
		window.removeEventListener("storage", onStorage);
	};
}

export function setTheme(next: ThemePreference) {
	preference = next;
	try {
		localStorage.setItem(THEME_STORAGE_KEY, next);
	} catch {
		// Not persisted, but still applied for this session.
	}
	apply(next);
	emit();
}

/** Apply the stored theme. index.html does this before paint as well. */
export function initTheme() {
	apply(preference);
}

export function useTheme() {
	const current = useSyncExternalStore(
		subscribe,
		() => preference,
		() => "system" as ThemePreference,
	);
	const resolved = useSyncExternalStore(
		subscribe,
		() => resolve(preference),
		() => "light" as ResolvedTheme,
	);
	const toggle = useCallback(() => {
		setTheme(resolve(preference) === "dark" ? "light" : "dark");
	}, []);
	return { theme: current, resolvedTheme: resolved, setTheme, toggle };
}

import { useCallback, useSyncExternalStore } from "react";

/** Classic is the official Pterodactyl panel's palette: a dark theme with its own colours. */
export type ThemePreference = "light" | "dark" | "classic" | "system";
export type ResolvedTheme = "light" | "dark";

/** The theme this browser's user picked. Absent means "the panel's default". */
export const THEME_STORAGE_KEY = "panel:theme";
/** The admins' default, remembered so index.html can apply it before the panel's settings load. */
export const DEFAULT_THEME_STORAGE_KEY = "panel:default-theme";

export const THEMES: ThemePreference[] = ["light", "dark", "classic", "system"];

const media = () =>
	typeof window === "undefined"
		? null
		: window.matchMedia("(prefers-color-scheme: dark)");

function read(key: string): ThemePreference | null {
	try {
		const stored = localStorage.getItem(key);
		if (THEMES.includes(stored as ThemePreference)) {
			return stored as ThemePreference;
		}
	} catch {
		// Storage can be unavailable (privacy mode).
	}
	return null;
}

function write(key: string, value: ThemePreference | null) {
	try {
		if (value) localStorage.setItem(key, value);
		else localStorage.removeItem(key);
	} catch {
		// Not persisted, but still applied for this session.
	}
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

const browser = typeof window !== "undefined";
const listeners = new Set<() => void>();
/** The user's own pick, or null to follow the panel's default. */
let choice: ThemePreference | null = browser ? read(THEME_STORAGE_KEY) : null;
let panelDefault: ThemePreference =
	(browser ? read(DEFAULT_THEME_STORAGE_KEY) : null) ?? "system";

const effective = () => choice ?? panelDefault;

function changed() {
	apply(effective());
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	const mq = media();
	const onSystemChange = () => {
		if (effective() === "system") changed();
	};
	const onStorage = (event: StorageEvent) => {
		if (event.key === THEME_STORAGE_KEY) choice = read(THEME_STORAGE_KEY);
		else if (event.key === DEFAULT_THEME_STORAGE_KEY)
			panelDefault = read(DEFAULT_THEME_STORAGE_KEY) ?? "system";
		else return;
		changed();
	};
	mq?.addEventListener("change", onSystemChange);
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		mq?.removeEventListener("change", onSystemChange);
		window.removeEventListener("storage", onStorage);
	};
}

/** Picks a theme for this browser, or `null` to follow the panel's default again. */
export function setTheme(next: ThemePreference | null) {
	choice = next;
	write(THEME_STORAGE_KEY, next);
	changed();
}

/** The admins' default, from the panel's settings. Applies wherever the user hasn't picked their own. */
export function setPanelDefaultTheme(next: ThemePreference) {
	if (next === panelDefault) return;
	panelDefault = next;
	write(DEFAULT_THEME_STORAGE_KEY, next);
	changed();
}

/** Apply the theme. index.html does this before paint as well. */
export function initTheme() {
	apply(effective());
}

export function useTheme() {
	const theme = useSyncExternalStore(
		subscribe,
		effective,
		() => "system" as ThemePreference,
	);
	const ownChoice = useSyncExternalStore(
		subscribe,
		() => choice,
		() => null,
	);
	const defaultTheme = useSyncExternalStore(
		subscribe,
		() => panelDefault,
		() => "system" as ThemePreference,
	);
	const resolvedTheme = useSyncExternalStore(
		subscribe,
		() => resolve(effective()),
		() => "light" as ResolvedTheme,
	);
	const toggle = useCallback(() => {
		setTheme(resolve(effective()) === "dark" ? "light" : "dark");
	}, []);
	return {
		/** What's showing: the user's pick, or the panel's default. */
		theme,
		/** The user's own pick; null while following the panel's default. */
		choice: ownChoice,
		panelDefault: defaultTheme,
		resolvedTheme,
		setTheme,
		toggle,
	};
}

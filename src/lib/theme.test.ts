import { beforeEach, describe, expect, it, vi } from "vitest";

/** A fresh copy of the module, as a new page load would get. */
async function load() {
	vi.resetModules();
	return import("./theme");
}

const classes = () => document.documentElement.classList;

beforeEach(() => {
	localStorage.clear();
	document.documentElement.className = "";
	window.matchMedia = vi.fn().mockReturnValue({
		matches: false,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	});
});

describe("theme", () => {
	it("follows the panel's default until the user picks one", async () => {
		const theme = await load();
		theme.initTheme();
		expect(classes().contains("dark")).toBe(false);

		theme.setPanelDefaultTheme("classic");
		expect(classes().contains("classic")).toBe(true);
		expect(classes().contains("dark")).toBe(true);

		theme.setTheme("light");
		expect(classes().contains("classic")).toBe(false);
		expect(classes().contains("dark")).toBe(false);
		// A later change of default doesn't override the user's pick.
		theme.setPanelDefaultTheme("dark");
		expect(classes().contains("dark")).toBe(false);

		theme.setTheme(null);
		expect(classes().contains("dark")).toBe(true);
		expect(localStorage.getItem(theme.THEME_STORAGE_KEY)).toBeNull();
	});

	it("remembers the default for the next page load, before the settings arrive", async () => {
		(await load()).setPanelDefaultTheme("classic");

		const next = await load();
		next.initTheme();
		expect(classes().contains("classic")).toBe(true);
	});
});

/** The parts of a Monaco language registration used to match file names. */
export interface LanguageInfo {
	id: string;
	extensions?: string[];
	filenames?: string[];
}

/** Common game-server files Monaco has no language for, mapped to the closest one it has. */
const OVERRIDES: Record<string, string> = {
	// Our own highlighter; Monaco's INI also claims it.
	".properties": "properties",
	".toml": "ini",
	".cfg": "ini",
	".conf": "ini",
	".env": "ini",
	".mcmeta": "json",
	".json5": "json",
	".jsonc": "json",
	".log": "plaintext",
	".txt": "plaintext",
};

/** Picks the Monaco language for a file name, or "plaintext" when nothing matches. */
export function languageFor(name: string, languages: LanguageInfo[]): string {
	const lower = name.trim().toLowerCase();
	if (!lower) return "plaintext";
	for (const language of languages) {
		if (language.filenames?.some((file) => file.toLowerCase() === lower)) {
			return language.id;
		}
	}
	const dot = lower.lastIndexOf(".");
	if (dot === -1) return "plaintext";
	// ".env" is a whole name as well as an extension.
	const extension = lower.slice(dot);
	if (OVERRIDES[extension]) return OVERRIDES[extension];
	for (const language of languages) {
		if (language.extensions?.some((ext) => ext.toLowerCase() === extension)) {
			return language.id;
		}
	}
	return "plaintext";
}

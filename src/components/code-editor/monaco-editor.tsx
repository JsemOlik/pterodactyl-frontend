import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import CssWorker from "monaco-editor/language/css/css.worker?worker";
import HtmlWorker from "monaco-editor/language/html/html.worker?worker";
import JsonWorker from "monaco-editor/language/json/json.worker?worker";
import TsWorker from "monaco-editor/language/typescript/ts.worker?worker";
import { useEffect, useRef } from "react";
import { languageFor } from "#/lib/file-language";
import { useTheme } from "#/lib/theme";
import type { CodeEditorProps } from "./index";

// Use the bundled copy, never the CDN the wrapper loads from by default.
self.MonacoEnvironment = {
	getWorker(_id, label) {
		switch (label) {
			case "json":
				return new JsonWorker();
			case "css":
			case "scss":
			case "less":
				return new CssWorker();
			case "html":
			case "handlebars":
			case "razor":
				return new HtmlWorker();
			case "typescript":
			case "javascript":
				return new TsWorker();
			default:
				return new EditorWorker();
		}
	},
};
loader.config({ monaco });

// Monaco reads .properties as INI, which colours only part of keys like "allow-flight".
monaco.languages.register({ id: "properties", extensions: [".properties"] });
monaco.languages.setMonarchTokensProvider("properties", {
	tokenizer: {
		root: [
			[/^\s*[#!].*$/, "comment"],
			[
				/^(\s*)([^=:\s]+)(\s*[=:]\s*)(true|false)(\s*)$/,
				["", "type", "delimiter", "keyword", ""],
			],
			[
				/^(\s*)([^=:\s]+)(\s*[=:]\s*)(-?\d+(?:\.\d+)?)(\s*)$/,
				["", "type", "delimiter", "number", ""],
			],
			[
				/^(\s*)([^=:\s]+)(\s*[=:]\s*)(.*)$/,
				["", "type", "delimiter", "string"],
			],
		],
	},
});

const THEME = "panel";

let canvas: HTMLCanvasElement | undefined;

/** Any CSS colour (oklch, var(), with alpha) as the #rrggbbaa Monaco needs. */
function hex(color: string): string {
	canvas ??= document.createElement("canvas");
	canvas.width = canvas.height = 1;
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) return "#00000000";
	context.clearRect(0, 0, 1, 1);
	context.fillStyle = "#000";
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
	return `#${[r, g, b, a].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** A Monaco theme built from the panel's own colour tokens, so it follows light, dark and Classic. */
function defineTheme(dark: boolean) {
	const style = getComputedStyle(document.documentElement);
	const token = (name: string) => hex(style.getPropertyValue(name).trim());
	const fg = token("--fg").slice(0, 7);
	const surface = token("--surface");
	const raised = token("--surface-raised");
	monaco.editor.defineTheme(THEME, {
		base: dark ? "vs-dark" : "vs",
		inherit: true,
		rules: [],
		colors: {
			"editor.background": surface,
			"editor.foreground": token("--fg"),
			"editorGutter.background": surface,
			"editorLineNumber.foreground": token("--fg-faint"),
			"editorLineNumber.activeForeground": token("--fg-muted"),
			"editor.lineHighlightBackground": `${fg}0d`,
			"editor.lineHighlightBorder": "#00000000",
			"editor.selectionBackground": `${token("--accent").slice(0, 7)}55`,
			"editor.inactiveSelectionBackground": `${token("--accent").slice(0, 7)}30`,
			"editorCursor.foreground": token("--accent"),
			"editorIndentGuide.background1": token("--border"),
			"editorIndentGuide.activeBackground1": token("--border-strong"),
			"editorWhitespace.foreground": token("--border-strong"),
			"editorWidget.background": raised,
			"editorWidget.border": token("--border-strong"),
			"editorSuggestWidget.background": raised,
			"editorSuggestWidget.border": token("--border-strong"),
			"editorHoverWidget.background": raised,
			"editorHoverWidget.border": token("--border-strong"),
			"input.background": surface,
			"input.border": token("--border-strong"),
			focusBorder: token("--accent"),
			"scrollbarSlider.background": `${fg}1f`,
			"scrollbarSlider.hoverBackground": `${fg}33`,
			"scrollbarSlider.activeBackground": `${fg}47`,
			"scrollbar.shadow": "#00000000",
		},
	});
	monaco.editor.setTheme(THEME);
}

export default function MonacoEditor({
	value,
	onChange,
	onSave,
	fileName,
	readOnly,
	line,
	label,
}: CodeEditorProps) {
	const { theme, resolvedTheme } = useTheme();
	const dark = resolvedTheme === "dark";
	const save = useRef(onSave);
	save.current = onSave;

	// The theme's classes are on <html> by now, so the tokens read are the new ones.
	// biome-ignore lint/correctness/useExhaustiveDependencies: re-read the tokens whenever the panel theme changes.
	useEffect(() => defineTheme(dark), [dark, theme]);

	const font = getComputedStyle(document.documentElement)
		.getPropertyValue("--font-mono")
		.trim();

	return (
		<Editor
			value={value}
			onChange={(next) => onChange(next ?? "")}
			language={languageFor(fileName, monaco.languages.getLanguages())}
			theme={THEME}
			beforeMount={() => defineTheme(dark)}
			onMount={(editor) => {
				editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () =>
					save.current(),
				);
				if (line) {
					editor.setPosition({ lineNumber: line, column: 1 });
					editor.revealLineInCenter(line);
					editor.focus();
				}
			}}
			loading={null}
			options={{
				ariaLabel: label,
				readOnly,
				domReadOnly: readOnly,
				automaticLayout: true,
				fontFamily: font || undefined,
				fontSize: 13,
				lineHeight: 20,
				fontLigatures: false,
				minimap: { enabled: false },
				scrollBeyondLastLine: false,
				padding: { top: 12, bottom: 12 },
				renderLineHighlight: "line",
				smoothScrolling: true,
				tabSize: 4,
				detectIndentation: true,
				wordWrap: "off",
				stickyScroll: { enabled: false },
				fixedOverflowWidgets: true,
				overviewRulerBorder: false,
				hideCursorInOverviewRuler: true,
			}}
		/>
	);
}

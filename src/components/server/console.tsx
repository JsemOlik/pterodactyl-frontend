import "@xterm/xterm/css/xterm.css";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "#/components/ui/input";
import { cn } from "#/lib/utils";
import { type ConsoleLine, useServerSocket } from "./socket";

const theme = {
	background: "#0b0b0d",
	foreground: "#d4d4d8",
	cursor: "#0b0b0d",
	selectionBackground: "#3f3f46",
	black: "#18181b",
	red: "#f87171",
	green: "#4ade80",
	yellow: "#facc15",
	blue: "#60a5fa",
	magenta: "#c084fc",
	cyan: "#22d3ee",
	white: "#e4e4e7",
	brightBlack: "#71717a",
	brightRed: "#fca5a5",
	brightGreen: "#86efac",
	brightYellow: "#fde047",
	brightBlue: "#93c5fd",
	brightMagenta: "#d8b4fe",
	brightCyan: "#67e8f9",
	brightWhite: "#fafafa",
};

const reset = "\x1b[0m";

/** A line as the terminal shows it: Wings' own messages are marked. */
export function formatLine(line: ConsoleLine): string {
	switch (line.kind) {
		case "daemon":
			return `\x1b[1;33m[Wings]${reset} \x1b[33m${line.text}${reset}`;
		case "error":
			return `\x1b[1;31m[Wings]${reset} \x1b[31m${line.text}${reset}`;
		case "install":
			return `\x1b[90m${line.text}${reset}`;
		default:
			return `${line.text}${reset}`;
	}
}

/** The server's console output, as a read-only terminal. */
export function ConsoleOutput({ className }: { className?: string }) {
	const { t } = useTranslation();
	const { subscribe } = useServerSocket();
	const container = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const element = container.current;
		if (!element) return;
		const terminal = new Terminal({
			theme,
			disableStdin: true,
			cursorStyle: "underline",
			cursorInactiveStyle: "none",
			fontFamily:
				"ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
			fontSize: 13,
			lineHeight: 1.2,
			scrollback: 2000,
			allowProposedApi: false,
		});
		const fit = new FitAddon();
		terminal.loadAddon(fit);
		terminal.open(element);
		terminal.textarea?.setAttribute("aria-label", t("server.console.output"));
		fit.fit();

		const resize = new ResizeObserver(() => fit.fit());
		resize.observe(element);
		const unsubscribe = subscribe((line) => terminal.writeln(formatLine(line)));
		return () => {
			unsubscribe();
			resize.disconnect();
			terminal.dispose();
		};
	}, [subscribe, t]);

	return (
		<div
			className={cn(
				"overflow-hidden rounded-t-lg border border-border bg-[#0b0b0d] p-3",
				className,
			)}
		>
			<div ref={container} className="size-full" />
		</div>
	);
}

/** Where commands are typed. Up and Down walk back through what was sent. */
export function CommandInput({ disabled }: { disabled: boolean }) {
	const { t } = useTranslation();
	const { send } = useServerSocket();
	const [value, setValue] = useState("");
	const history = useRef<string[]>([]);
	const position = useRef(-1);

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				const command = value.trim();
				if (!command || !send("send command", command)) return;
				history.current = [
					command,
					...history.current.filter((entry) => entry !== command),
				].slice(0, 50);
				position.current = -1;
				setValue("");
			}}
		>
			<Input
				aria-label={t("server.console.command")}
				placeholder={
					disabled
						? t("server.console.commandOffline")
						: t("server.console.commandPlaceholder")
				}
				disabled={disabled}
				autoComplete="off"
				spellCheck={false}
				className="h-10 rounded-t-none border-t-0 font-mono text-xs"
				value={value}
				onChange={(event) => {
					position.current = -1;
					setValue(event.target.value);
				}}
				onKeyDown={(event) => {
					if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
					event.preventDefault();
					const next =
						event.key === "ArrowUp"
							? Math.min(position.current + 1, history.current.length - 1)
							: position.current - 1;
					position.current = Math.max(next, -1);
					setValue(
						position.current < 0 ? "" : history.current[position.current],
					);
				}}
			/>
		</form>
	);
}

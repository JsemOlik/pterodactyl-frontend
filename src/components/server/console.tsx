import "@xterm/xterm/css/xterm.css";
import { FitAddon } from "@xterm/addon-fit";
import { type ITheme, Terminal } from "@xterm/xterm";
import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "#/components/ui/input";
import { useTheme } from "#/lib/theme";
import { cn } from "#/lib/utils";
import { type ConsoleLine, useServerSocket } from "./socket";

const defaultTheme: ITheme = {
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

/** The official panel's console colours. */
const classicTheme: ITheme = {
	background: "#1f2933",
	foreground: "#cccccc",
	cursor: "#1f2933",
	selectionBackground: "#faf089",
	selectionForeground: "#131a20",
	black: "#131a20",
	red: "#e54b4b",
	green: "#9ece58",
	yellow: "#faed70",
	blue: "#396fe2",
	magenta: "#bb80b3",
	cyan: "#2ddafd",
	white: "#d0d0d0",
	brightBlack: "rgba(255, 255, 255, 0.2)",
	brightRed: "#ff5370",
	brightGreen: "#c3e88d",
	brightYellow: "#ffcb6b",
	brightBlue: "#82aaff",
	brightMagenta: "#c792ea",
	brightCyan: "#89ddff",
	brightWhite: "#ffffff",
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
	const { theme: preference } = useTheme();
	const theme = preference === "classic" ? classicTheme : defaultTheme;
	const container = useRef<HTMLDivElement>(null);
	const terminalRef = useRef<Terminal | null>(null);
	const [scrolledUp, setScrolledUp] = useState(false);

	useEffect(() => {
		const element = container.current;
		if (!element) return;
		const terminal = new Terminal({
			theme: defaultTheme,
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

		terminalRef.current = terminal;

		// Scrolling up shows the jump button; new output arriving while scrolled up keeps it there.
		const checkScroll = () => {
			const buffer = terminal.buffer.active;
			setScrolledUp(buffer.viewportY < buffer.baseY);
		};
		const scrolled = terminal.onScroll(checkScroll);
		const written = terminal.onWriteParsed(checkScroll);

		const resize = new ResizeObserver(() => fit.fit());
		resize.observe(element);
		const unsubscribe = subscribe((line) => terminal.writeln(formatLine(line)));
		return () => {
			unsubscribe();
			scrolled.dispose();
			written.dispose();
			terminalRef.current = null;
			resize.disconnect();
			terminal.dispose();
		};
	}, [subscribe, t]);

	useEffect(() => {
		if (terminalRef.current) terminalRef.current.options.theme = theme;
	}, [theme]);

	return (
		<div
			className={cn(
				"relative overflow-hidden rounded-t-lg border border-border p-3",
				className,
			)}
			style={{ background: theme.background }}
		>
			<div ref={container} className="size-full" />
			<button
				type="button"
				tabIndex={scrolledUp ? 0 : -1}
				aria-hidden={!scrolledUp}
				onClick={() => terminalRef.current?.scrollToBottom()}
				className={cn(
					"absolute right-5 bottom-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-xs font-medium text-white shadow-popover backdrop-blur-sm",
					"transition-[opacity,translate,background-color] duration-200 ease-(--ease-enter) hover:bg-black/80",
					scrolledUp
						? "translate-y-0 opacity-100"
						: "pointer-events-none translate-y-2 opacity-0",
				)}
			>
				<ArrowDown className="size-3.5" />
				{t("server.console.jumpToLatest")}
			</button>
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

import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { getMyServerWebsocket } from "#/api/generated";
import { listMyServerBackupsQueryKey } from "#/api/generated/@tanstack/react-query.gen";
import { addSample, type StatsSample } from "#/lib/stats-history";
import {
	type PowerState,
	parseStats,
	type SocketStatus,
	type Stats,
	WingsSocket,
} from "#/lib/wings-socket";
import { useMyServerKey } from "./use-server";

/** How many console lines to keep for when the console mounts again. */
const BACKLOG = 500;

/** A console line, and where it came from. */
export interface ConsoleLine {
	kind: "output" | "install" | "daemon" | "error";
	text: string;
}

interface ServerSocket {
	status: SocketStatus;
	/** The process state Wings last reported, or null before it has. */
	state: PowerState | null;
	stats: Stats | null;
	/** Recent stats, oldest first, for the resource graphs. */
	history: StatsSample[];
	/** Why the socket gave up, when `status` is "failed". */
	error: string | null;
	send: (event: string, ...args: string[]) => boolean;
	/** Replays the backlog, then calls `listener` for each new line. */
	subscribe: (listener: (line: ConsoleLine) => void) => () => void;
}

const Context = createContext<ServerSocket | null>(null);

/**
 * Keeps one Wings websocket open for a server while its pages are shown, so
 * moving between tabs doesn't drop the console.
 */
export function ServerSocketProvider({
	server,
	children,
}: {
	/** The server's identifier in `/api/v1/servers/{server}`. */
	server: string;
	children: React.ReactNode;
}) {
	const queryClient = useQueryClient();
	const serverKey = useMyServerKey();
	const [status, setStatus] = useState<SocketStatus>("connecting");
	const [state, setState] = useState<PowerState | null>(null);
	const [stats, setStats] = useState<Stats | null>(null);
	const [history, setHistory] = useState<StatsSample[]>([]);
	const [error, setError] = useState<string | null>(null);
	const socket = useRef<WingsSocket | null>(null);
	const backlog = useRef<ConsoleLine[]>([]);
	const listeners = useRef(new Set<(line: ConsoleLine) => void>());

	useEffect(() => {
		backlog.current = [];
		setState(null);
		setStats(null);
		setError(null);

		const push = (line: ConsoleLine) => {
			backlog.current.push(line);
			if (backlog.current.length > BACKLOG) backlog.current.shift();
			for (const listener of listeners.current) listener(line);
		};
		// The server's install state lives on the panel; refetch it when
		// Wings says that changed.
		const refetchServer = () =>
			queryClient.invalidateQueries({ queryKey: serverKey });

		const wings = new WingsSocket({
			credentials: async () => {
				const { data } = await getMyServerWebsocket({
					path: { server },
					throwOnError: true,
				});
				return data;
			},
			onStatus: setStatus,
			onEvent: (event, args) => {
				switch (event) {
					case "status":
						setState(args[0] as PowerState);
						return;
					case "stats": {
						const next = parseStats(args[0]);
						if (next) {
							setStats(next);
							setHistory((history) => addSample(history, next, Date.now()));
							setState(next.state);
						}
						return;
					}
					case "console output":
						for (const text of args) push({ kind: "output", text });
						return;
					case "install output":
						for (const text of args) push({ kind: "install", text });
						return;
					case "daemon message":
						for (const text of args) push({ kind: "daemon", text });
						return;
					case "daemon error":
						for (const text of args) push({ kind: "error", text });
						return;
					// Root admins see the move's progress while the server goes to another node.
					case "transfer logs":
						for (const text of args) push({ kind: "daemon", text });
						return;
					case "jwt error":
						setError(args[0] ?? null);
						return;
					case "install started":
					case "install completed":
					case "backup restore completed":
					case "transfer status":
						void refetchServer();
						return;
				}
				// Sent as "backup completed:<uuid>", after Wings has told the panel.
				if (event.startsWith("backup completed")) {
					void queryClient.invalidateQueries({
						queryKey: listMyServerBackupsQueryKey({ path: { server } }),
					});
				}
			},
		});
		socket.current = wings;
		wings.connect();
		return () => {
			wings.close();
			socket.current = null;
		};
	}, [server, serverKey, queryClient]);

	const send = useCallback(
		(event: string, ...args: string[]) =>
			socket.current?.send(event, ...args) ?? false,
		[],
	);
	const subscribe = useCallback((listener: (line: ConsoleLine) => void) => {
		for (const line of backlog.current) listener(line);
		listeners.current.add(listener);
		return () => {
			listeners.current.delete(listener);
		};
	}, []);

	const value = useMemo(
		() => ({ status, state, stats, history, error, send, subscribe }),
		[status, state, stats, history, error, send, subscribe],
	);
	return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useServerSocket(): ServerSocket {
	const socket = useContext(Context);
	if (!socket) {
		throw new Error("useServerSocket needs a ServerSocketProvider above it.");
	}
	return socket;
}

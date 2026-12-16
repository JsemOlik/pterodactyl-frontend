/** What Wings says a server's process is doing. */
export type PowerState = "offline" | "starting" | "running" | "stopping";

/** The `stats` event's payload. */
export interface Stats {
	state: PowerState;
	memory_bytes: number;
	memory_limit_bytes: number;
	cpu_absolute: number;
	disk_bytes: number;
	uptime: number;
	network: { rx_bytes: number; tx_bytes: number };
}

export type SocketStatus =
	| "connecting"
	| "connected"
	| "reconnecting"
	| "failed";

export interface Credentials {
	socket: string;
	token: string;
}

export interface WingsSocketOptions {
	/** Fetches a fresh URL and token; called on every (re)connect and refresh. */
	credentials: () => Promise<Credentials>;
	/** Every event Wings sends, except the auth handshake. */
	onEvent: (event: string, args: string[]) => void;
	onStatus: (status: SocketStatus) => void;
	/** For tests. */
	WebSocket?: typeof WebSocket;
	/** Milliseconds to wait before reconnect attempt `n` (starting at 1). */
	backoff?: (attempt: number) => number;
}

const defaultBackoff = (attempt: number) =>
	Math.min(30_000, 1000 * 2 ** (attempt - 1));

/**
 * One connection to a server's Wings websocket. Authenticates with a panel
 * token, renews it when Wings says it's expiring, and reconnects with backoff
 * when the connection drops.
 */
export class WingsSocket {
	private socket: WebSocket | null = null;
	private authenticated = false;
	private closed = false;
	private attempt = 0;
	private retry: ReturnType<typeof setTimeout> | null = null;
	private readonly options: Required<WingsSocketOptions>;

	constructor(options: WingsSocketOptions) {
		this.options = {
			WebSocket: globalThis.WebSocket,
			backoff: defaultBackoff,
			...options,
		};
	}

	connect(): void {
		this.closed = false;
		this.options.onStatus(this.attempt === 0 ? "connecting" : "reconnecting");
		void this.open();
	}

	close(): void {
		this.closed = true;
		if (this.retry) clearTimeout(this.retry);
		this.retry = null;
		const socket = this.socket;
		this.socket = null;
		socket?.close();
	}

	/** Sends an event once authenticated; returns whether it was sent. */
	send(event: string, ...args: string[]): boolean {
		if (!this.socket || !this.authenticated) return false;
		this.socket.send(JSON.stringify({ event, args }));
		return true;
	}

	private async open(): Promise<void> {
		let credentials: Credentials;
		try {
			credentials = await this.options.credentials();
		} catch {
			this.scheduleReconnect();
			return;
		}
		if (this.closed) return;

		const socket = new this.options.WebSocket(credentials.socket);
		this.socket = socket;
		this.authenticated = false;

		socket.onopen = () => this.authenticate(socket, credentials.token);
		socket.onmessage = (message) => this.receive(socket, message.data);
		socket.onclose = () => {
			if (this.socket !== socket) return;
			this.socket = null;
			this.authenticated = false;
			this.scheduleReconnect();
		};
	}

	private authenticate(socket: WebSocket, token: string): void {
		socket.send(JSON.stringify({ event: "auth", args: [token] }));
	}

	private async refresh(socket: WebSocket): Promise<void> {
		try {
			const { token } = await this.options.credentials();
			if (this.socket === socket) this.authenticate(socket, token);
		} catch {
			// The socket stays up until the old token expires; Wings then
			// closes it and the reconnect fetches a token again.
		}
	}

	private receive(socket: WebSocket, data: unknown): void {
		if (this.socket !== socket || typeof data !== "string") return;
		let message: { event?: string; args?: string[] };
		try {
			message = JSON.parse(data);
		} catch {
			return;
		}
		const event = message.event ?? "";
		const args = message.args ?? [];

		switch (event) {
			case "auth success":
				// Wings also confirms a token renewal this way; only a new
				// connection needs the backlog.
				if (!this.authenticated) {
					this.authenticated = true;
					this.attempt = 0;
					this.options.onStatus("connected");
					this.send("send logs");
				}
				return;
			case "token expiring":
			case "token expired":
				void this.refresh(socket);
				return;
			case "jwt error":
				// The panel refused this user the socket (permissions changed,
				// server gone). Retrying with a new token won't help.
				this.options.onEvent(event, args);
				this.close();
				this.options.onStatus("failed");
				return;
			default:
				this.options.onEvent(event, args);
		}
	}

	private scheduleReconnect(): void {
		if (this.closed) return;
		this.attempt++;
		this.options.onStatus("reconnecting");
		this.retry = setTimeout(() => {
			this.retry = null;
			void this.open();
		}, this.options.backoff(this.attempt));
	}
}

/** Parses a `stats` event's argument. */
export function parseStats(raw: string | undefined): Stats | null {
	if (!raw) return null;
	try {
		return JSON.parse(raw) as Stats;
	} catch {
		return null;
	}
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type SocketStatus, WingsSocket } from "./wings-socket";

class FakeSocket {
	static all: FakeSocket[] = [];
	sent: { event: string; args: string[] }[] = [];
	onopen: (() => void) | null = null;
	onmessage: ((message: { data: string }) => void) | null = null;
	onclose: (() => void) | null = null;
	closed = false;

	constructor(readonly url: string) {
		FakeSocket.all.push(this);
	}

	send(data: string) {
		this.sent.push(JSON.parse(data));
	}

	close() {
		this.closed = true;
	}

	/** Wings sending an event. */
	emit(event: string, ...args: string[]) {
		this.onmessage?.({ data: JSON.stringify({ event, args }) });
	}

	/** The connection dropping. */
	drop() {
		this.onclose?.();
	}
}

const flush = () => vi.advanceTimersByTimeAsync(0);

function setup() {
	let issued = 0;
	const credentials = vi.fn(async () => ({
		socket: "wss://node.test/api/servers/abc/ws",
		token: `token-${++issued}`,
	}));
	const events: [string, string[]][] = [];
	const statuses: SocketStatus[] = [];
	const socket = new WingsSocket({
		credentials,
		onEvent: (event, args) => events.push([event, args]),
		onStatus: (status) => statuses.push(status),
		WebSocket: FakeSocket as unknown as typeof WebSocket,
		backoff: () => 1000,
	});
	return { socket, credentials, events, statuses };
}

describe("WingsSocket", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		FakeSocket.all = [];
	});
	afterEach(() => vi.useRealTimers());

	it("authenticates, asks for the backlog, and passes events on", async () => {
		const { socket, events, statuses } = setup();
		socket.connect();
		await flush();
		const ws = FakeSocket.all[0];
		ws.onopen?.();
		expect(ws.url).toBe("wss://node.test/api/servers/abc/ws");
		expect(ws.sent).toEqual([{ event: "auth", args: ["token-1"] }]);

		expect(socket.send("send command", "say hi")).toBe(false);
		ws.emit("auth success");
		ws.emit("status", "running");
		ws.emit("console output", "Done (1.2s)!");

		expect(statuses).toEqual(["connecting", "connected"]);
		expect(ws.sent[1]).toEqual({ event: "send logs", args: [] });
		expect(events).toEqual([
			["status", ["running"]],
			["console output", ["Done (1.2s)!"]],
		]);
		expect(socket.send("send command", "say hi")).toBe(true);
		expect(ws.sent[2]).toEqual({ event: "send command", args: ["say hi"] });
	});

	it("renews the token on the same connection without asking for logs again", async () => {
		const { socket, credentials } = setup();
		socket.connect();
		await flush();
		const ws = FakeSocket.all[0];
		ws.onopen?.();
		ws.emit("auth success");

		ws.emit("token expiring");
		await flush();
		ws.emit("auth success");

		expect(credentials).toHaveBeenCalledTimes(2);
		expect(FakeSocket.all).toHaveLength(1);
		expect(ws.sent.map((m) => m.event)).toEqual(["auth", "send logs", "auth"]);
		expect(ws.sent[2].args).toEqual(["token-2"]);
	});

	it("reconnects with a fresh token after the connection drops", async () => {
		const { socket, statuses } = setup();
		socket.connect();
		await flush();
		FakeSocket.all[0].onopen?.();
		FakeSocket.all[0].emit("auth success");

		FakeSocket.all[0].drop();
		expect(statuses.at(-1)).toBe("reconnecting");
		expect(FakeSocket.all).toHaveLength(1);

		await vi.advanceTimersByTimeAsync(1000);
		const second = FakeSocket.all[1];
		second.onopen?.();
		expect(second.sent[0]).toEqual({ event: "auth", args: ["token-2"] });
		second.emit("auth success");
		expect(statuses.at(-1)).toBe("connected");
	});

	it("gives up on a jwt error", async () => {
		const { socket, events, statuses } = setup();
		socket.connect();
		await flush();
		const ws = FakeSocket.all[0];
		ws.onopen?.();
		ws.emit("jwt error", "permission denied");
		ws.drop();
		await vi.advanceTimersByTimeAsync(5000);

		expect(ws.closed).toBe(true);
		expect(statuses.at(-1)).toBe("failed");
		expect(events).toEqual([["jwt error", ["permission denied"]]]);
		expect(FakeSocket.all).toHaveLength(1);
	});

	it("stops reconnecting once closed", async () => {
		const { socket } = setup();
		socket.connect();
		await flush();
		FakeSocket.all[0].drop();
		socket.close();
		await vi.advanceTimersByTimeAsync(5000);
		expect(FakeSocket.all).toHaveLength(1);
	});
});

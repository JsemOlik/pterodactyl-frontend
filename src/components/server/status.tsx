import {
	Cpu,
	HardDrive,
	MemoryStick,
	Network,
	Play,
	RotateCw,
	Skull,
	Square,
	Timer,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { MyServer } from "#/api/generated/types.gen";
import { Button } from "#/components/ui/button";
import { formatBytes, formatUptime } from "#/lib/units";
import { cn } from "#/lib/utils";
import type { PowerState } from "#/lib/wings-socket";
import { useServerSocket } from "./socket";

/** Whether the signed-in user holds a permission on this server. */
export function can(server: Pick<MyServer, "permissions">, permission: string) {
	return server.permissions.some((held) => held === "*" || held === permission);
}

const stateColor: Record<PowerState, string> = {
	running: "bg-success",
	starting: "bg-warning",
	stopping: "bg-warning",
	offline: "bg-danger",
};

/** A coloured dot and a word for what the server's process is doing. */
export function PowerStateIndicator({
	state,
	className,
}: {
	state: PowerState | null;
	className?: string;
}) {
	const { t } = useTranslation();
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-xs text-fg-muted",
				className,
			)}
		>
			<span
				aria-hidden
				className={cn(
					"size-2 rounded-full",
					state ? stateColor[state] : "bg-fg-subtle",
					(state === "starting" || state === "stopping") && "animate-pulse",
				)}
			/>
			{t(`server.state.${state ?? "unknown"}`)}
		</span>
	);
}

/** Start, restart and stop; stop turns into kill while the server is stopping. */
export function PowerButtons({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { status, state, send } = useServerSocket();
	// Wings refuses power actions while installing, suspended, restoring or moving.
	const ready =
		status === "connected" &&
		state !== null &&
		!server.status &&
		!server.is_node_under_maintenance &&
		!server.is_transferring;
	const power = (action: string) => send("set state", action);

	return (
		<div className="flex flex-wrap items-center gap-2">
			{can(server, "control.start") ? (
				<Button
					variant="secondary"
					disabled={!ready || state !== "offline"}
					onClick={() => power("start")}
				>
					<Play />
					{t("server.power.start")}
				</Button>
			) : null}
			{can(server, "control.restart") ? (
				<Button
					variant="secondary"
					disabled={!ready || state === "offline"}
					onClick={() => power("restart")}
				>
					<RotateCw />
					{t("server.power.restart")}
				</Button>
			) : null}
			{can(server, "control.stop") ? (
				state === "stopping" ? (
					<Button
						variant="danger"
						disabled={!ready}
						onClick={() => power("kill")}
					>
						<Skull />
						{t("server.power.kill")}
					</Button>
				) : (
					<Button
						variant="danger"
						disabled={!ready || state === "offline"}
						onClick={() => power("stop")}
					>
						<Square />
						{t("server.power.stop")}
					</Button>
				)
			) : null}
		</div>
	);
}

/** CPU, memory, disk, network and uptime, live from Wings. */
export function StatCards({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { stats, state } = useServerSocket();
	const offline = state === "offline" || state === null;
	const unlimited = t("server.stats.unlimited");
	const mib = (value: number) =>
		value > 0 ? formatBytes(value * 1024 * 1024) : null;

	return (
		<div className="grid content-start gap-2 sm:grid-cols-2 lg:grid-cols-1">
			<Stat
				icon={<Timer />}
				label={t("server.stats.uptime")}
				value={
					offline || !stats
						? t("server.state.offline")
						: formatUptime(stats.uptime)
				}
			/>
			<Stat
				icon={<Cpu />}
				label={t("server.stats.cpu")}
				value={offline || !stats ? "—" : `${stats.cpu_absolute.toFixed(1)}%`}
				limit={server.limits.cpu > 0 ? `${server.limits.cpu}%` : unlimited}
			/>
			<Stat
				icon={<MemoryStick />}
				label={t("server.stats.memory")}
				value={offline || !stats ? "—" : formatBytes(stats.memory_bytes)}
				limit={mib(server.limits.memory) ?? unlimited}
			/>
			<Stat
				icon={<HardDrive />}
				label={t("server.stats.disk")}
				value={stats ? formatBytes(stats.disk_bytes) : "—"}
				limit={mib(server.limits.disk) ?? unlimited}
			/>
			<Stat
				icon={<Network />}
				label={t("server.stats.network")}
				value={
					offline || !stats
						? "—"
						: `↓ ${formatBytes(stats.network.rx_bytes)}  ↑ ${formatBytes(stats.network.tx_bytes)}`
				}
			/>
		</div>
	);
}

function Stat({
	icon,
	label,
	value,
	limit,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	limit?: string;
}) {
	return (
		<div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
			<span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-fg-subtle [&_svg]:size-4">
				{icon}
			</span>
			<div className="min-w-0">
				<p className="text-xs leading-tight text-fg-muted">{label}</p>
				<p className="truncate font-mono text-sm text-fg tabular-nums">
					{value}
					{limit ? <span className="text-fg-subtle"> / {limit}</span> : null}
				</p>
			</div>
		</div>
	);
}

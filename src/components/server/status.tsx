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
	Wifi,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { MyServer } from "#/api/generated/types.gen";
import { CopyButton } from "#/components/copy-button";
import { Button } from "#/components/ui/button";
import {
	formatBytes,
	formatUptime,
	type UsageLevel,
	usageLevel,
} from "#/lib/units";
import { cn } from "#/lib/utils";
import type { PowerState } from "#/lib/wings-socket";
import { useServerSocket } from "./socket";
import { addressOf } from "./use-server";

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

const MIB = 1024 * 1024;

/** The address, then uptime, CPU, memory, disk and network, live from Wings. Stretches to the height of what sits beside it. */
export function StatCards({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { stats, state } = useServerSocket();
	const offline = state === "offline" || state === null;
	const live = offline ? null : stats;
	const unlimited = t("server.stats.unlimited");
	const { cpu, memory, disk } = server.limits;
	const mib = (value: number) => (value > 0 ? formatBytes(value * MIB) : null);
	const address = addressOf(server);

	return (
		<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-6">
			<Stat
				icon={<Wifi />}
				label={t("server.stats.address")}
				value={address}
				action={
					<CopyButton value={address} iconOnly variant="ghost" size="icon-sm" />
				}
			/>
			<Stat
				icon={<Timer />}
				label={t("server.stats.uptime")}
				value={live ? formatUptime(live.uptime) : t("server.state.offline")}
			/>
			<Stat
				icon={<Cpu />}
				label={t("server.stats.cpu")}
				value={live ? `${live.cpu_absolute.toFixed(1)}%` : "—"}
				limit={cpu > 0 ? `${cpu}%` : unlimited}
				level={live ? usageLevel(live.cpu_absolute, cpu) : "normal"}
			/>
			<Stat
				icon={<MemoryStick />}
				label={t("server.stats.memory")}
				value={live ? formatBytes(live.memory_bytes) : "—"}
				limit={mib(memory) ?? unlimited}
				level={live ? usageLevel(live.memory_bytes, memory * MIB) : "normal"}
			/>
			<Stat
				icon={<HardDrive />}
				label={t("server.stats.disk")}
				value={stats ? formatBytes(stats.disk_bytes) : "—"}
				limit={mib(disk) ?? unlimited}
				level={stats ? usageLevel(stats.disk_bytes, disk * MIB) : "normal"}
			/>
			<Stat
				icon={<Network />}
				label={t("server.stats.network")}
				value={
					live
						? `↓ ${formatBytes(live.network.rx_bytes)}  ↑ ${formatBytes(live.network.tx_bytes)}`
						: "—"
				}
			/>
		</div>
	);
}

const levelTile: Record<UsageLevel, string> = {
	normal: "bg-surface-sunken text-fg-muted",
	high: "bg-warning text-gray-950",
	critical: "bg-danger text-white",
};

function Stat({
	icon,
	label,
	value,
	limit,
	level = "normal",
	action,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	limit?: string;
	level?: UsageLevel;
	action?: ReactNode;
}) {
	return (
		<div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-3.5">
			<span
				className={cn(
					"flex size-12 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 [&_svg]:size-6",
					levelTile[level],
				)}
			>
				{icon}
			</span>
			<div className="min-w-0 flex-1">
				<p className="text-sm text-fg-muted">{label}</p>
				<p className="truncate font-mono text-lg font-medium text-fg tabular-nums">
					{value}
					{limit ? (
						<span className="text-sm font-normal text-fg-subtle">
							{" "}
							/ {limit}
						</span>
					) : null}
				</p>
			</div>
			{action}
		</div>
	);
}

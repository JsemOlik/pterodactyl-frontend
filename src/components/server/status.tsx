import {
	Check,
	CloudDownload,
	CloudUpload,
	Cpu,
	HardDrive,
	MemoryStick,
	Play,
	RotateCw,
	Skull,
	Square,
	Timer,
	Users,
	Wifi,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { MyServer } from "#/api/generated/types.gen";
import { Button } from "#/components/ui/button";
import {
	formatBytes,
	formatUptime,
	type UsageLevel,
	usageLevel,
} from "#/lib/units";
import { cn } from "#/lib/utils";
import type { PowerState } from "#/lib/wings-socket";
import { reportsPlayers, usePlayers } from "./players";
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

/** The address, then uptime, CPU, memory, disk and network in and out, live from Wings. Stretches to the height of what sits beside it. */
export function StatCards({
	server,
	showAddress = true,
}: {
	server: MyServer;
	showAddress?: boolean;
}) {
	const { t } = useTranslation();
	const { stats, state } = useServerSocket();
	const offline = state === "offline" || state === null;
	const live = offline ? null : stats;
	const unlimited = t("server.stats.unlimited");
	const { cpu, memory, disk } = server.limits;
	const mib = (value: number) => (value > 0 ? formatBytes(value * MIB) : null);
	const address = addressOf(server);
	const minecraft = reportsPlayers(server);
	const players = usePlayers(server, state === "running");

	return (
		<div
			className={cn(
				"grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1",
				!showAddress
					? "lg:grid-rows-6"
					: minecraft
						? "lg:grid-rows-8"
						: "lg:grid-rows-7",
			)}
		>
			{showAddress ? <AddressStat address={address} /> : null}
			<Stat
				icon={<Timer />}
				label={t("server.stats.uptime")}
				value={live ? formatUptime(live.uptime) : t("server.state.offline")}
				level={state === "starting" ? "high" : "normal"}
			/>
			{minecraft ? (
				<Stat
					icon={<Users />}
					label={t("server.stats.players")}
					value={players ? String(players.online) : "—"}
					limit={players ? String(players.max) : undefined}
				/>
			) : null}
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
				icon={<CloudDownload />}
				label={t("server.stats.networkIn")}
				value={live ? formatBytes(live.network.rx_bytes) : "—"}
			/>
			<Stat
				icon={<CloudUpload />}
				label={t("server.stats.networkOut")}
				value={live ? formatBytes(live.network.tx_bytes) : "—"}
			/>
		</div>
	);
}

const levelTile: Record<UsageLevel | "copied", string> = {
	normal: "bg-(--stat-tile) text-fg-muted",
	copied: "bg-success text-white",
	high: "bg-warning text-gray-950",
	critical: "bg-danger text-white",
};

function Stat({
	icon,
	label,
	value,
	limit,
	level = "normal",
	onClick,
	title,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	limit?: string;
	level?: UsageLevel | "copied";
	/** Makes the whole card a button. */
	onClick?: () => void;
	title?: string;
}) {
	const Card = onClick ? "button" : "div";
	return (
		<Card
			type={onClick ? "button" : undefined}
			onClick={onClick}
			title={title}
			className={cn(
				"stat-card flex items-center gap-3.5 rounded-xl bg-surface px-3.5 py-2.5 text-left",
				onClick &&
					"cursor-pointer transition-[background-color,scale] duration-150 ease-(--ease-snappy) hover:bg-hover active:scale-[0.98]",
			)}
		>
			<span
				className={cn(
					"stat-card-tile flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 [&_svg]:size-[22px]",
					levelTile[level],
				)}
			>
				{icon}
			</span>
			<div className="min-w-0 flex-1">
				<p className="stat-card-label text-sm text-fg-muted">{label}</p>
				<p className="stat-card-value truncate text-lg font-medium text-fg tabular-nums">
					{value}
					{limit ? (
						<span className="stat-card-limit text-sm font-normal text-fg-subtle">
							{" "}
							/ {limit}
						</span>
					) : null}
				</p>
			</div>
		</Card>
	);
}

/** The server's address; clicking anywhere on the card copies it. */
function AddressStat({ address }: { address: string }) {
	const { t } = useTranslation();
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 1500);
		return () => clearTimeout(timer);
	}, [copied]);

	return (
		<Stat
			icon={copied ? <Check /> : <Wifi />}
			label={copied ? t("common.copied") : t("server.stats.address")}
			value={address}
			level={copied ? "copied" : "normal"}
			title={t("server.stats.copyAddress")}
			onClick={async () => {
				await navigator.clipboard.writeText(address);
				setCopied(true);
			}}
		/>
	);
}

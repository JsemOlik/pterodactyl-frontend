import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { listNodeServersOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { NodeResource, NodeServer } from "#/api/generated/types.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { PowerStateIndicator } from "#/components/server/status";
import { Card, CardHeader, CardTitle } from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { formatBytes } from "#/lib/units";
import { cn } from "#/lib/utils";
import type { PowerState } from "#/lib/wings-socket";
import { byUsage, USAGE_COLUMNS, type UsageColumn, usedPercent } from "./usage";

const MIB = 1024 * 1024;

const amounts: Record<
	UsageColumn,
	(server: NodeServer) => { used: string; limit: string | null }
> = {
	cpu: (server) => ({
		used: `${server.cpu.toFixed(1)}%`,
		limit: server.cpu_limit > 0 ? `${server.cpu_limit}%` : null,
	}),
	memory: (server) => ({
		used: formatBytes(server.memory),
		limit:
			server.memory_limit > 0 ? formatBytes(server.memory_limit * MIB) : null,
	}),
	disk: (server) => ({
		used: formatBytes(server.disk),
		limit: server.disk_limit > 0 ? formatBytes(server.disk_limit * MIB) : null,
	}),
};

/** The node's servers and what each uses right now, the biggest user first. `cpus` is as for the graphs. */
export function NodeServers({
	node,
	cpus,
}: {
	node: NodeResource;
	cpus: number | undefined;
}) {
	const { t } = useTranslation();
	const [column, setColumn] = useState<UsageColumn>("memory");
	const canOpen = useAdminAccess().can("servers", "read");
	const { data: servers, error } = useQuery({
		...listNodeServersOptions({ path: { node: node.id } }),
		refetchInterval: 10_000,
		retry: false,
	});

	return (
		<Card className="lg:col-span-2">
			<CardHeader className="flex flex-row items-center justify-between">
				<CardTitle>{t("admin.node.usage.servers")}</CardTitle>
				{servers && servers.length > 0 ? (
					<span className="text-xs text-fg-muted tabular-nums">
						{t("admin.node.usage.running", {
							running: servers.filter(
								(server) => server.state && server.state !== "offline",
							).length,
							count: servers.length,
						})}
					</span>
				) : null}
			</CardHeader>
			{error && !servers ? (
				<p className="px-4 pb-4 text-sm text-fg-muted">{error.message}</p>
			) : !servers ? (
				<div className="flex flex-col gap-2 px-4 pb-4">
					<Skeleton className="h-6" />
					<Skeleton className="h-6" />
				</div>
			) : servers.length === 0 ? (
				<p className="px-4 pb-4 text-sm text-fg-muted">
					{t("admin.node.usage.noServers")}
				</p>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{t("admin.nodes.name")}</TableHead>
							<TableHead>{t("admin.node.usage.state")}</TableHead>
							{USAGE_COLUMNS.map((key) => (
								<TableHead
									key={key}
									aria-sort={column === key ? "descending" : "none"}
								>
									<button
										type="button"
										onClick={() => setColumn(key)}
										className={cn(
											"inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring",
											column === key && "text-fg",
										)}
									>
										{t(`admin.node.usage.columns.${key}`)}
										<ArrowDown
											aria-hidden
											className={cn("size-3", column !== key && "invisible")}
										/>
									</button>
								</TableHead>
							))}
						</TableRow>
					</TableHeader>
					<TableBody>
						{byUsage(servers, column).map((server) => (
							<TableRow key={server.id}>
								<TableCell className="font-medium">
									{canOpen ? (
										<Link
											to="/admin/servers/$serverId"
											params={{ serverId: server.id }}
											className="hover:underline"
										>
											{server.name}
										</Link>
									) : (
										server.name
									)}
								</TableCell>
								<TableCell>
									<PowerStateIndicator
										state={(server.state as PowerState | null) ?? null}
									/>
								</TableCell>
								{USAGE_COLUMNS.map((key) => (
									<UsageCell
										key={key}
										amount={amounts[key](server)}
										percent={usedPercent(server, key, {
											memory: node.memory,
											disk: node.disk,
											cpus,
										})}
									/>
								))}
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</Card>
	);
}

function UsageCell({
	amount,
	percent,
}: {
	amount: { used: string; limit: string | null };
	percent: number | null;
}) {
	return (
		<TableCell className="min-w-36">
			<span className="text-fg tabular-nums">{amount.used}</span>
			{amount.limit ? (
				<span className="text-xs text-fg-subtle tabular-nums">
					{" "}
					/ {amount.limit}
				</span>
			) : null}
			{percent === null ? null : (
				<span
					aria-hidden
					className="mt-1 block h-1 w-full max-w-40 overflow-hidden rounded-full bg-active"
				>
					<span
						className="block h-full rounded-full bg-(--series-1)"
						style={{ width: `${percent}%` }}
					/>
				</span>
			)}
		</TableCell>
	);
}

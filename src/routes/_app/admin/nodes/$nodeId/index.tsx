import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import {
	getNodeSystemInformationOptions,
	listAllocationsOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import { NodeGraphs } from "#/components/admin/nodes/node-graphs";
import { NodeServers } from "#/components/admin/nodes/node-servers";
import { Badge } from "#/components/ui/badge";
import { Card, CardHeader, CardTitle } from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import { formatMebibytes } from "#/lib/units";
import { useNode } from "./route";

export const Route = createFileRoute("/_app/admin/nodes/$nodeId/")({
	component: NodeOverview,
});

function NodeOverview() {
	const { t } = useTranslation();
	const node = useNode();
	const system = useQuery({
		...getNodeSystemInformationOptions({ path: { node: node.id } }),
		retry: false,
		staleTime: 10_000,
	});
	const allocations = useQuery({
		...listAllocationsOptions({
			path: { node: node.id },
			query: { per_page: 1 },
		}),
		select: (page) => page.total,
	});
	const address = `${node.scheme}://${node.fqdn}:${node.daemon_listen}`;
	const overallocate = (percent: number) =>
		percent === -1 ? "∞" : percent > 0 ? `+${percent}%` : null;

	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle>{t("admin.node.status")}</CardTitle>
					{system.isPending ? (
						<Badge>{t("admin.node.checking")}</Badge>
					) : system.isError ? (
						<Badge variant="danger" dot>
							{t("admin.node.offline")}
						</Badge>
					) : (
						<Badge variant="success" dot>
							{t("admin.node.online")}
						</Badge>
					)}
				</CardHeader>
				<div className="px-4 pb-4">
					{system.isPending ? (
						<div className="flex flex-col gap-2">
							<Skeleton className="h-5" />
							<Skeleton className="h-5" />
						</div>
					) : system.isError ? (
						<p className="text-sm text-fg-muted">
							{t("admin.node.offlineBody", { address })}
						</p>
					) : (
						<Details>
							<Detail label={t("admin.node.version")}>
								{system.data.version}
							</Detail>
							<Detail label={t("admin.node.system")}>
								{system.data.os} / {system.data.architecture}
							</Detail>
							<Detail label={t("admin.node.kernel")}>
								{system.data.kernel_version}
							</Detail>
							<Detail label={t("admin.node.cpus")}>
								{system.data.cpu_count}
							</Detail>
						</Details>
					)}
				</div>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>{t("admin.node.limits")}</CardTitle>
				</CardHeader>
				<div className="px-4 pb-4">
					<Details>
						<Detail label={t("admin.nodes.memory")}>
							{formatMebibytes(node.memory)}{" "}
							<span className="text-fg-subtle">
								{overallocate(node.memory_overallocate)}
							</span>
						</Detail>
						<Detail label={t("admin.nodes.disk")}>
							{formatMebibytes(node.disk)}{" "}
							<span className="text-fg-subtle">
								{overallocate(node.disk_overallocate)}
							</span>
						</Detail>
						<Detail label={t("admin.node.allocated")}>
							{allocations.data ?? "…"}
						</Detail>
						<Detail label={t("admin.nodeForm.uploadSize")}>
							{node.upload_size}
						</Detail>
					</Details>
				</div>
			</Card>
			<NodeGraphs node={node} cpus={system.data?.cpu_count} />
			<NodeServers node={node} cpus={system.data?.cpu_count} />
			<Card className="lg:col-span-2">
				<div className="p-4">
					<Details>
						<Detail label={t("admin.node.address")}>
							<span className="font-mono text-xs">{address}</span>
						</Detail>
						<Detail label={t("admin.node.sftp")}>
							<span className="font-mono text-xs">
								{node.fqdn}:{node.daemon_sftp}
							</span>
						</Detail>
						<Detail label={t("admin.node.location")}>
							{node.location.short}
						</Detail>
						<Detail label={t("admin.node.uuid")}>
							<span className="font-mono text-xs">{node.uuid}</span>
						</Detail>
					</Details>
				</div>
			</Card>
		</div>
	);
}

function Details({ children }: { children: React.ReactNode }) {
	return <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{children}</dl>;
}

function Detail({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-xs text-fg-subtle">{label}</dt>
			<dd className="text-sm text-fg">{children}</dd>
		</div>
	);
}

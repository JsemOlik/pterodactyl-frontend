import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus, Server, X } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
	listNodesOptions,
	listServersOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { SearchInput } from "#/components/admin/search-input";
import { ServerStatusBadge } from "#/components/admin/server-status";
import { Pagination } from "#/components/pagination";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Button, buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { idParam, pageParam, textParam } from "#/lib/search";
import { formatMebibytes } from "#/lib/units";

const PER_PAGE = 50;

export const Route = createFileRoute("/_app/admin/servers/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; node?: number; owner?: number; page?: number } => ({
		search: textParam(search.search),
		node: idParam(search.node),
		owner: idParam(search.owner),
		page: pageParam(search.page),
	}),
	component: ServersPage,
});

function ServersPage() {
	const { t } = useTranslation();
	const { search, node, owner, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const { data: nodes } = useQuery({
		...listNodesOptions({ query: { per_page: 100 } }),
		select: (result) => result.data,
	});
	const { data, isPending } = useQuery({
		...listServersOptions({
			query: {
				search,
				node_id: node,
				owner_id: owner,
				page,
				per_page: PER_PAGE,
			},
		}),
		placeholderData: keepPreviousData,
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: value, page: undefined }),
				replace: true,
			}),
		[navigate],
	);

	const canManage = useAdminAccess().can("servers", "write");
	const createButton = canManage && (
		<Link
			to="/admin/servers/new"
			className={buttonVariants({ variant: "primary" })}
		>
			<Plus />
			{t("admin.servers.create")}
		</Link>
	);
	const empty = data?.total === 0 && !search && !node && !owner;
	const nodeItems = [
		{ value: "all", label: t("admin.servers.allNodes") },
		...(nodes ?? []).map((item) => ({
			value: String(item.id),
			label: item.name,
		})),
	];

	return (
		<Page>
			<PageHeader
				title={t("admin.servers.title")}
				description={t("admin.servers.description")}
				actions={empty ? null : createButton}
			/>
			{empty ? (
				<EmptyState
					icon={<Server />}
					title={t("admin.servers.emptyTitle")}
					action={createButton}
				>
					{t("admin.servers.emptyBody")}
				</EmptyState>
			) : (
				<>
					<div className="flex flex-wrap items-center gap-2">
						<SearchInput value={search} onSearch={onSearch} />
						{owner ? (
							<Button
								variant="secondary"
								onClick={() =>
									navigate({
										search: (prev) => ({
											...prev,
											owner: undefined,
											page: undefined,
										}),
									})
								}
							>
								{t("admin.servers.ownedBy", {
									username: data?.data[0]?.owner.username ?? `#${owner}`,
								})}
								<X />
							</Button>
						) : null}
						<Select
							items={nodeItems}
							value={node ? String(node) : "all"}
							onValueChange={(value) =>
								navigate({
									search: (prev) => ({
										...prev,
										node: value === "all" ? undefined : Number(value),
										page: undefined,
									}),
								})
							}
						>
							<SelectTrigger
								aria-label={t("admin.servers.node")}
								className="h-8 w-44"
							/>
							<SelectContent>
								{nodeItems.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<Card>
						{isPending || !data ? (
							<div className="flex flex-col gap-2 p-4">
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
							</div>
						) : data.total === 0 ? (
							<p className="p-6 text-center text-sm text-fg-muted">
								{t("admin.servers.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.servers.name")}</TableHead>
										<TableHead>{t("admin.servers.owner")}</TableHead>
										<TableHead>{t("admin.servers.node")}</TableHead>
										<TableHead>{t("admin.servers.address")}</TableHead>
										<TableHead className="text-right">
											{t("admin.servers.memory")}
										</TableHead>
										<TableHead className="text-right">
											{t("admin.servers.disk")}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((server) => (
										<TableRow key={server.id}>
											<TableCell>
												<div className="flex items-center gap-2">
													<Link
														to="/admin/servers/$serverId"
														params={{ serverId: server.id }}
														className="font-medium hover:underline"
													>
														{server.name}
													</Link>
													<ServerStatusBadge status={server.status} />
												</div>
												<div className="text-xs text-fg-muted">
													{server.egg.name} ·{" "}
													<span className="font-mono">{server.short_id}</span>
												</div>
											</TableCell>
											<TableCell className="text-fg-muted">
												<Link
													to="/admin/users/$userId"
													params={{ userId: server.owner.id }}
													className="hover:text-fg hover:underline"
												>
													{server.owner.username}
												</Link>
											</TableCell>
											<TableCell className="text-fg-muted">
												{server.node.name}
											</TableCell>
											<TableCell className="font-mono text-xs text-fg-muted">
												{server.allocation.ip_alias ?? server.allocation.ip}:
												{server.allocation.port}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{server.memory === 0
													? t("admin.servers.unlimited")
													: formatMebibytes(server.memory)}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{server.disk === 0
													? t("admin.servers.unlimited")
													: formatMebibytes(server.disk)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</Card>
					{data ? (
						<Pagination page={data.current_page} lastPage={data.last_page} />
					) : null}
				</>
			)}
		</Page>
	);
}

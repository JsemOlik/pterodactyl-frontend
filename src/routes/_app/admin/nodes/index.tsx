import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MapPin, Plus, Server } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
	listNodeStatusesOptions,
	listNodesOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { useAllLocations } from "#/components/admin/node-form";
import { OnlineHeart } from "#/components/admin/nodes/online-heart";
import { SearchInput } from "#/components/admin/search-input";
import { Pagination } from "#/components/pagination";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { buttonVariants } from "#/components/ui/button";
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

export const Route = createFileRoute("/_app/admin/nodes/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; location?: number; page?: number } => ({
		search: textParam(search.search),
		location: idParam(search.location),
		page: pageParam(search.page),
	}),
	component: NodesPage,
});

function NodesPage() {
	const { t } = useTranslation();
	const { search, location, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const { data: locations } = useAllLocations();
	const { data, isPending } = useQuery({
		...listNodesOptions({
			query: { search, location_id: location, page, per_page: PER_PAGE },
		}),
		placeholderData: keepPreviousData,
	});
	const { data: online } = useQuery({
		...listNodeStatusesOptions(),
		select: (nodes) => new Map(nodes.map((node) => [node.id, node.online])),
		refetchInterval: 30_000,
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: value, page: undefined }),
				replace: true,
			}),
		[navigate],
	);

	const canManage = useAdminAccess().can("nodes", "write");
	const createButton = canManage && (
		<Link
			to="/admin/nodes/new"
			className={buttonVariants({ variant: "primary" })}
		>
			<Plus />
			{t("admin.nodes.create")}
		</Link>
	);

	if (locations && locations.length === 0) {
		return (
			<Page className="max-w-5xl 2xl:max-w-6xl">
				<PageHeader
					title={t("admin.nodes.title")}
					description={t("admin.nodes.description")}
				/>
				<EmptyState
					icon={<MapPin />}
					title={t("admin.nodes.emptyTitle")}
					action={
						<Link
							to="/admin/locations"
							className={buttonVariants({ variant: "primary" })}
						>
							{t("admin.nodes.goToLocations")}
						</Link>
					}
				>
					{t("admin.nodes.noLocationsBody")}
				</EmptyState>
			</Page>
		);
	}

	const empty = data?.total === 0 && !search && !location;
	const locationItems = [
		{ value: "all", label: t("admin.allocations.all") },
		...(locations ?? []).map((item) => ({
			value: String(item.id),
			label: item.short,
		})),
	];

	return (
		<Page>
			<PageHeader
				title={t("admin.nodes.title")}
				description={t("admin.nodes.description")}
				actions={empty ? null : createButton}
			/>
			{empty ? (
				<EmptyState
					icon={<Server />}
					title={t("admin.nodes.emptyTitle")}
					action={createButton}
				>
					{t("admin.nodes.emptyBody")}
				</EmptyState>
			) : (
				<>
					<div className="flex flex-wrap items-center gap-2">
						<SearchInput value={search} onSearch={onSearch} />
						<Select
							items={locationItems}
							value={location ? String(location) : "all"}
							onValueChange={(value) =>
								navigate({
									search: (prev) => ({
										...prev,
										location: value === "all" ? undefined : Number(value),
										page: undefined,
									}),
								})
							}
						>
							<SelectTrigger
								aria-label={t("admin.nodes.location")}
								className="h-8 w-40"
							/>
							<SelectContent>
								{locationItems.map((item) => (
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
								{t("admin.nodes.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.nodes.name")}</TableHead>
										<TableHead>{t("admin.nodes.location")}</TableHead>
										<TableHead>{t("admin.nodes.fqdn")}</TableHead>
										<TableHead className="text-right">
											{t("admin.nodes.memory")}
										</TableHead>
										<TableHead className="text-right">
											{t("admin.nodes.disk")}
										</TableHead>
										<TableHead>{t("admin.nodes.visibility")}</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((node) => (
										<TableRow key={node.id}>
											<TableCell className="font-medium">
												<OnlineHeart online={online?.get(node.id)} />
												<Link
													to="/admin/nodes/$nodeId"
													params={{ nodeId: node.id }}
													className="hover:underline"
												>
													{node.name}
												</Link>
												{node.maintenance_mode ? (
													<Badge variant="warning" className="ml-2">
														{t("admin.nodes.maintenance")}
													</Badge>
												) : null}
											</TableCell>
											<TableCell className="text-fg-muted">
												{node.location.short}
											</TableCell>
											<TableCell className="font-mono text-xs text-fg-muted">
												{node.scheme}://{node.fqdn}:{node.daemon_listen}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{formatMebibytes(node.memory)}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{formatMebibytes(node.disk)}
											</TableCell>
											<TableCell>
												<Badge variant={node.public ? "neutral" : "outline"}>
													{t(
														node.public
															? "admin.nodes.public"
															: "admin.nodes.private",
													)}
												</Badge>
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

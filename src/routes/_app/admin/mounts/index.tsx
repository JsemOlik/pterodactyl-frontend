import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, FolderSymlink, Plus } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { listMountsOptions } from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { SearchInput } from "#/components/admin/search-input";
import { Pagination } from "#/components/pagination";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { pageParam, textParam } from "#/lib/search";

const PER_PAGE = 50;

export const Route = createFileRoute("/_app/admin/mounts/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; page?: number } => ({
		search: textParam(search.search),
		page: pageParam(search.page),
	}),
	component: MountsPage,
});

function MountsPage() {
	const { t } = useTranslation();
	const { search, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const { data, isPending } = useQuery({
		...listMountsOptions({ query: { search, page, per_page: PER_PAGE } }),
		placeholderData: keepPreviousData,
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({ search: { search: value }, replace: true }),
		[navigate],
	);

	const canManage = useAdminAccess().can("mounts", "write");
	const createButton = canManage && (
		<Link
			to="/admin/mounts/new"
			className={buttonVariants({ variant: "primary" })}
		>
			<Plus />
			{t("admin.mounts.create")}
		</Link>
	);
	const empty = data?.total === 0 && !search;

	return (
		<Page>
			<PageHeader
				title={t("admin.mounts.title")}
				description={t("admin.mounts.description")}
				actions={empty ? null : createButton}
			/>
			{empty ? (
				<EmptyState
					icon={<FolderSymlink />}
					title={t("admin.mounts.emptyTitle")}
					action={createButton}
				>
					{t("admin.mounts.emptyBody")}
				</EmptyState>
			) : (
				<>
					<SearchInput value={search} onSearch={onSearch} />
					<Card>
						{isPending || !data ? (
							<div className="flex flex-col gap-2 p-4">
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
							</div>
						) : data.total === 0 ? (
							<p className="p-6 text-center text-sm text-fg-muted">
								{t("admin.mounts.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.mounts.name")}</TableHead>
										<TableHead>
											{t("admin.mounts.source")} → {t("admin.mounts.target")}
										</TableHead>
										<TableHead className="text-right">
											{t("admin.mounts.eggs")}
										</TableHead>
										<TableHead className="text-right">
											{t("admin.mounts.nodes")}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((mount) => (
										<TableRow key={mount.id}>
											<TableCell>
												<Link
													to="/admin/mounts/$mountId"
													params={{ mountId: mount.id }}
													className="font-medium hover:underline"
												>
													{mount.name}
												</Link>
												<div className="mt-0.5 flex gap-1">
													{mount.read_only ? (
														<Badge variant="outline">
															{t("admin.mounts.readOnlyBadge")}
														</Badge>
													) : null}
													{mount.user_mountable ? (
														<Badge variant="outline">
															{t("admin.mounts.userBadge")}
														</Badge>
													) : null}
												</div>
											</TableCell>
											<TableCell className="font-mono text-xs text-fg-muted">
												<span className="inline-flex items-center gap-1.5">
													{mount.source}
													<ArrowRight className="size-3 text-fg-subtle" />
													{mount.target}
												</span>
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{mount.eggs_count}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{mount.nodes_count}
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

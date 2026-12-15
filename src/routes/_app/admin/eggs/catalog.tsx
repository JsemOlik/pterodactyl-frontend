import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Download, ExternalLink, RefreshCw } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	importCatalogEggMutation,
	listEggCatalogOptions,
	listEggCatalogQueryKey,
	listEggsQueryKey,
	listTagsQueryKey,
	refreshEggCatalogMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { CatalogEgg } from "#/api/generated/types.gen";
import { SearchInput } from "#/components/admin/search-input";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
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
import { toast } from "#/components/ui/toaster";
import { catalogCategories, filterCatalog } from "#/lib/catalog";
import { textParam } from "#/lib/search";

export const Route = createFileRoute("/_app/admin/eggs/catalog")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; category?: string } => ({
		search: textParam(search.search),
		category: textParam(search.category),
	}),
	component: CatalogPage,
});

function CatalogPage() {
	const { t } = useTranslation();
	const { search, category } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const queryClient = useQueryClient();
	const catalog = useQuery({
		...listEggCatalogOptions(),
		staleTime: 10 * 60_000,
	});
	const refresh = useMutation({
		...refreshEggCatalogMutation(),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: listEggCatalogQueryKey() }),
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: value }),
				replace: true,
			}),
		[navigate],
	);

	const eggs = catalog.data?.data ?? [];
	const shown = filterCatalog(eggs, search, category);
	const categoryItems = [
		{ value: "all", label: t("admin.catalog.allCategories") },
		...catalogCategories(eggs).map((value) => ({
			value,
			label: t(`admin.catalog.categories.${value}`, { defaultValue: value }),
		})),
	];

	return (
		<Page>
			<Link
				to="/admin/eggs"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.eggs.back")}
			</Link>
			<PageHeader
				title={t("admin.catalog.title")}
				description={t("admin.catalog.description")}
				actions={
					<Button
						disabled={refresh.isPending || catalog.isFetching}
						onClick={() => refresh.mutate({})}
					>
						<RefreshCw
							className={catalog.isFetching ? "animate-spin" : undefined}
						/>
						{t("admin.catalog.refresh")}
					</Button>
				}
			/>
			{catalog.isError ? (
				<EmptyState
					icon={<Download />}
					title={t("admin.catalog.errorTitle")}
					action={
						<Button onClick={() => void catalog.refetch()}>
							{t("admin.catalog.retry")}
						</Button>
					}
				>
					{catalog.error.message}
				</EmptyState>
			) : (
				<>
					<div className="flex flex-col gap-2 sm:flex-row">
						<div className="flex-1">
							<SearchInput value={search} onSearch={onSearch} />
						</div>
						<Select
							items={categoryItems}
							value={category ?? "all"}
							onValueChange={(value) =>
								navigate({
									search: (prev) => ({
										...prev,
										category:
											!value || value === "all" ? undefined : String(value),
									}),
									replace: true,
								})
							}
						>
							<SelectTrigger
								className="sm:w-48"
								aria-label={t("admin.catalog.category")}
							/>
							<SelectContent>
								{categoryItems.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<Card>
						{catalog.isPending ? (
							<div className="flex flex-col gap-2 p-4">
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
							</div>
						) : shown.length === 0 ? (
							<p className="p-6 text-center text-sm text-fg-muted">
								{t("admin.catalog.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.eggs.name")}</TableHead>
										<TableHead className="hidden md:table-cell">
											{t("admin.catalog.category")}
										</TableHead>
										<TableHead className="w-0">
											<span className="sr-only">
												{t("admin.catalog.actions")}
											</span>
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{shown.map((egg) => (
										<CatalogRow key={egg.id} egg={egg} />
									))}
								</TableBody>
							</Table>
						)}
					</Card>
					{catalog.data ? (
						<p className="text-xs text-fg-subtle">
							{t("admin.catalog.count", {
								shown: shown.length,
								total: eggs.length,
							})}
						</p>
					) : null}
				</>
			)}
		</Page>
	);
}

function CatalogRow({ egg }: { egg: CatalogEgg }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	// The egg this row created, so it can link there instead of importing a duplicate.
	const [importedId, setImportedId] = useState<number | null>(null);
	const importEgg = useMutation({
		...importCatalogEggMutation(),
		onSuccess: async (created) => {
			setImportedId(created.id);
			toast.success(t("admin.eggs.imported", { name: created.name }));
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: listEggsQueryKey() }),
				queryClient.invalidateQueries({ queryKey: listTagsQueryKey() }),
			]);
		},
	});

	return (
		<TableRow>
			<TableCell className="whitespace-normal">
				<div className="flex items-center gap-1.5">
					<span className="font-medium">{egg.name}</span>
					<a
						href={egg.source_url}
						target="_blank"
						rel="noreferrer"
						className="text-fg-subtle hover:text-fg"
						aria-label={t("admin.catalog.view", { name: egg.name })}
					>
						<ExternalLink className="size-3.5" />
					</a>
				</div>
				{egg.description ? (
					<p className="mt-0.5 line-clamp-2 max-w-2xl text-xs text-fg-muted">
						{egg.description}
					</p>
				) : null}
			</TableCell>
			<TableCell className="hidden md:table-cell">
				{egg.category ? (
					<Badge variant="outline">
						{t(`admin.catalog.categories.${egg.category}`, {
							defaultValue: egg.category,
						})}
					</Badge>
				) : null}
			</TableCell>
			<TableCell className="text-right">
				{importedId === null ? (
					<Button
						size="sm"
						disabled={importEgg.isPending}
						aria-label={t("admin.catalog.importNamed", { name: egg.name })}
						onClick={() => importEgg.mutate({ body: { catalog_id: egg.id } })}
					>
						<Download />
						{importEgg.isPending
							? t("admin.catalog.importing")
							: t("admin.catalog.import")}
					</Button>
				) : (
					<Link
						to="/admin/eggs/$eggId"
						params={{ eggId: importedId }}
						className={buttonVariants({ size: "sm", variant: "ghost" })}
					>
						{t("admin.catalog.open")}
					</Link>
				)}
			</TableCell>
		</TableRow>
	);
}

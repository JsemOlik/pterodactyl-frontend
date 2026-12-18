import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Egg, LibraryBig, Plus, Upload } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
	importEggMutation,
	listEggsOptions,
	listEggsQueryKey,
	listTagsOptions,
	listTagsQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { EggIcon } from "#/api/generated/types.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { pickEggFile, reportImportError } from "#/components/admin/egg-file";
import { SearchInput } from "#/components/admin/search-input";
import { TagBadge } from "#/components/admin/tag-badge";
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
import { toast } from "#/components/ui/toaster";
import { eggIconClass, eggIconUrl } from "#/lib/egg-icons";
import { formatRelative } from "#/lib/format";
import { pageParam, textParam } from "#/lib/search";
import { cn } from "#/lib/utils";

const PER_PAGE = 50;

export const Route = createFileRoute("/_app/admin/eggs/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; tag?: string; page?: number } => ({
		search: textParam(search.search),
		tag: textParam(search.tag),
		page: pageParam(search.page),
	}),
	component: EggsPage,
});

/** Imports an egg file the admin picks, then opens it. */
function useImportEgg() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const importEgg = useMutation(importEggMutation());

	return {
		pending: importEgg.isPending,
		run: async () => {
			const file = await pickEggFile(t);
			if (!file) return;
			try {
				const egg = await importEgg.mutateAsync({ body: file });
				await Promise.all([
					queryClient.invalidateQueries({ queryKey: listEggsQueryKey() }),
					queryClient.invalidateQueries({ queryKey: listTagsQueryKey() }),
				]);
				toast.success(t("admin.eggs.imported", { name: egg.name }));
				await navigate({ to: "/admin/eggs/$eggId", params: { eggId: egg.id } });
			} catch (error) {
				if (!reportImportError(error, t)) throw error;
			}
		},
	};
}

function EggsPage() {
	const { t } = useTranslation();
	const { search, tag, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const importer = useImportEgg();
	const { data: tags = [] } = useQuery(listTagsOptions());
	const { data, isPending } = useQuery({
		...listEggsOptions({ query: { search, tag, page, per_page: PER_PAGE } }),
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

	const canManage = useAdminAccess().can("eggs", "write");
	const actions = canManage && (
		<>
			<Link to="/admin/eggs/catalog" className={buttonVariants()}>
				<LibraryBig />
				{t("admin.catalog.browse")}
			</Link>
			<Button disabled={importer.pending} onClick={() => void importer.run()}>
				<Upload />
				{t("admin.eggs.import")}
			</Button>
			<Link
				to="/admin/eggs/new"
				className={buttonVariants({ variant: "primary" })}
			>
				<Plus />
				{t("admin.eggs.create")}
			</Link>
		</>
	);
	const empty = data?.total === 0 && !search && !tag;
	const tagItems = [
		{ value: "all", label: t("admin.eggs.allTags") },
		...tags.map((item) => ({ value: item.slug, label: item.name })),
	];

	return (
		<Page>
			<PageHeader
				title={t("admin.eggs.title")}
				description={t("admin.eggs.description")}
				actions={empty ? null : actions}
			/>
			{empty ? (
				<EmptyState
					icon={<Egg />}
					title={t("admin.eggs.emptyTitle")}
					action={actions && <div className="flex gap-2">{actions}</div>}
				>
					{t("admin.eggs.emptyBody")}
				</EmptyState>
			) : (
				<>
					<div className="flex flex-wrap items-center gap-2">
						<SearchInput value={search} onSearch={onSearch} />
						<Select
							items={tagItems}
							value={tag ?? "all"}
							onValueChange={(value) =>
								navigate({
									search: (prev) => ({
										...prev,
										tag: value === "all" ? undefined : (value as string),
										page: undefined,
									}),
								})
							}
						>
							<SelectTrigger
								aria-label={t("admin.eggs.tags")}
								className="h-8 w-44"
							/>
							<SelectContent>
								{tagItems.map((item) => (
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
								{t("admin.eggs.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.eggs.name")}</TableHead>
										<TableHead>{t("admin.eggs.tags")}</TableHead>
										<TableHead>{t("admin.eggs.author")}</TableHead>
										<TableHead className="text-right">
											{t("admin.eggs.images")}
										</TableHead>
										<TableHead className="text-right">
											{t("admin.eggs.updated")}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((egg) => (
										<TableRow key={egg.id}>
											<TableCell className="max-w-80">
												<div className="flex items-center gap-3">
													<EggIconTile icon={egg.icon} />
													<div className="min-w-0">
														<Link
															to="/admin/eggs/$eggId"
															params={{ eggId: egg.id }}
															className="font-medium hover:underline"
														>
															{egg.name}
														</Link>
														{egg.description ? (
															<p className="truncate text-xs text-fg-subtle">
																{egg.description}
															</p>
														) : null}
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex flex-wrap gap-1">
													{egg.tags.map((item) => (
														<TagBadge key={item.id} tag={item} />
													))}
												</div>
											</TableCell>
											<TableCell className="text-fg-muted">
												{egg.author}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{egg.docker_images.length}
											</TableCell>
											<TableCell className="text-right text-fg-muted">
												{formatRelative(egg.updated_at)}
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

/** The egg's icon, or an empty square so names stay aligned. */
function EggIconTile({ icon }: { icon?: EggIcon | null }) {
	const src = eggIconUrl(icon);
	return src ? (
		<img
			src={src}
			alt=""
			draggable={false}
			className={cn(
				"size-8 shrink-0 rounded-md object-cover",
				eggIconClass(icon),
			)}
		/>
	) : (
		<span aria-hidden className="size-8 shrink-0 rounded-md bg-active" />
	);
}

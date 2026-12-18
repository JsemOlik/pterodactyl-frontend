import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createLocationMutation,
	deleteLocationMutation,
	listLocationsOptions,
	listLocationsQueryKey,
	updateLocationMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { LocationResource } from "#/api/generated/types.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { SearchInput } from "#/components/admin/search-input";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Pagination } from "#/components/pagination";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogPresence,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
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
import { pageParam, textParam } from "#/lib/search";

const PER_PAGE = 50;

export const Route = createFileRoute("/_app/admin/locations")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; page?: number } => ({
		search: textParam(search.search),
		page: pageParam(search.page),
	}),
	component: LocationsPage,
});

function LocationsPage() {
	const { t } = useTranslation();
	const { search, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState<LocationResource | "new" | null>(null);
	const [deleting, setDeleting] = useState<LocationResource | null>(null);
	const { data, isPending } = useQuery({
		...listLocationsOptions({ query: { search, page, per_page: PER_PAGE } }),
		placeholderData: keepPreviousData,
	});
	const remove = useMutation({
		...deleteLocationMutation(),
		onSuccess: () => {
			toast.success(t("admin.locations.deleted"));
			return queryClient.invalidateQueries({
				queryKey: listLocationsQueryKey(),
			});
		},
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({ search: { search: value }, replace: true }),
		[navigate],
	);

	const canManage = useAdminAccess().can("locations", "write");
	const createButton = canManage && (
		<Button variant="primary" onClick={() => setEditing("new")}>
			<Plus />
			{t("admin.locations.create")}
		</Button>
	);
	const empty = data?.total === 0 && !search;

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<PageHeader
				title={t("admin.locations.title")}
				description={t("admin.locations.description")}
				actions={empty ? null : createButton}
			/>
			{empty ? (
				<EmptyState
					icon={<MapPin />}
					title={t("admin.locations.emptyTitle")}
					action={createButton}
				>
					{t("admin.locations.emptyBody")}
				</EmptyState>
			) : (
				<>
					<SearchInput value={search} onSearch={onSearch} />
					<Card>
						{isPending || !data ? (
							<div className="flex flex-col gap-2 p-4">
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
								<Skeleton className="h-6" />
							</div>
						) : data.total === 0 ? (
							<p className="p-6 text-center text-sm text-fg-muted">
								{t("admin.locations.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>{t("admin.locations.short")}</TableHead>
										<TableHead>{t("admin.locations.long")}</TableHead>
										<TableHead className="text-right">
											{t("admin.locations.nodes")}
										</TableHead>
										<TableHead className="w-0" />
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((location) => (
										<TableRow key={location.id}>
											<TableCell className="font-medium">
												{location.short}
											</TableCell>
											<TableCell className="max-w-80 truncate text-fg-muted">
												{location.long}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												<Link
													to="/admin/nodes"
													search={{ location: location.id }}
													className="hover:underline"
												>
													{location.nodes_count}
												</Link>
											</TableCell>
											<TableCell>
												<div className="flex justify-end gap-1">
													<Button
														variant="ghost"
														size="icon-sm"
														aria-label={t("admin.locations.edit")}
														onClick={() => setEditing(location)}
													>
														<Pencil />
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														aria-label={t("common.delete")}
														onClick={() => setDeleting(location)}
													>
														<Trash2 />
													</Button>
												</div>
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

			<DialogPresence value={editing}>
				{(editing) => (
					<LocationDialog
						location={editing === "new" ? null : editing}
						onClose={() => setEditing(null)}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={(open) => !open && setDeleting(null)}
				title={t("admin.locations.deleteTitle", {
					short: deleting?.short ?? "",
				})}
				description={t("admin.locations.deleteBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() =>
					deleting
						? remove.mutateAsync({ path: { location: deleting.id } })
						: Promise.resolve()
				}
			/>
		</Page>
	);
}

function LocationDialog({
	location,
	onClose,
}: {
	location: LocationResource | null;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [short, setShort] = useState(location?.short ?? "");
	const [long, setLong] = useState(location?.long ?? "");
	const errors = useServerErrors();
	const create = useMutation(createLocationMutation());
	const update = useMutation(updateLocationMutation());
	const pending = create.isPending || update.isPending;

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						const body = { short, long: long.trim() || null };
						try {
							if (location) {
								await update.mutateAsync({
									path: { location: location.id },
									body,
								});
							} else {
								await create.mutateAsync({ body });
							}
							await queryClient.invalidateQueries({
								queryKey: listLocationsQueryKey(),
							});
							toast.success(
								t(
									location
										? "admin.locations.saved"
										: "admin.locations.created",
								),
							);
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{t(
								location
									? "admin.locations.editTitle"
									: "admin.locations.createTitle",
							)}
						</DialogTitle>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.locations.short")}
							htmlFor="short"
							error={errors.message("short")}
							hint={t("admin.locations.shortHint")}
						>
							<Input
								{...describedBy("short", errors.message("short"), true)}
								autoFocus
								value={short}
								onChange={(e) => setShort(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.locations.long")}
							htmlFor="long"
							error={errors.message("long")}
						>
							<Input
								{...describedBy("long", errors.message("long"))}
								value={long}
								onChange={(e) => setLong(e.target.value)}
							/>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={pending || short.trim() === ""}
						>
							{t("common.save")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

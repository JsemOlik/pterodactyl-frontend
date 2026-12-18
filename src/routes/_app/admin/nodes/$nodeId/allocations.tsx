import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Network, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createAllocationsMutation,
	deleteAllocationsMutation,
	listAllocationIpsOptions,
	listAllocationIpsQueryKey,
	listAllocationsOptions,
	listAllocationsQueryKey,
	updateAllocationMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { AllocationResource } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { Pagination } from "#/components/pagination";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPresence,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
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
import { Textarea } from "#/components/ui/textarea";
import { toast } from "#/components/ui/toaster";
import { pageParam, textParam } from "#/lib/search";
import { useNode } from "./route";

const PER_PAGE = 100;
type Assigned = "free" | "used";

export const Route = createFileRoute("/_app/admin/nodes/$nodeId/allocations")({
	validateSearch: (
		search: Record<string, unknown>,
	): { ip?: string; assigned?: Assigned; page?: number } => ({
		ip: textParam(search.ip),
		assigned:
			search.assigned === "free" || search.assigned === "used"
				? (search.assigned as Assigned)
				: undefined,
		page: pageParam(search.page),
	}),
	component: NodeAllocations,
});

/** `ip:port`, with IPv6 addresses bracketed. */
function address(allocation: AllocationResource): string {
	const ip = allocation.ip.includes(":") ? `[${allocation.ip}]` : allocation.ip;
	return `${ip}:${allocation.port}`;
}

function NodeAllocations() {
	const { t } = useTranslation();
	const node = useNode();
	const { ip, assigned, page = 1 } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const queryClient = useQueryClient();
	const [adding, setAdding] = useState(false);
	const [editing, setEditing] = useState<AllocationResource | null>(null);
	const [selected, setSelected] = useState<Set<number>>(new Set());
	const [deleting, setDeleting] = useState<number[] | null>(null);
	const path = { node: node.id };
	const ips = useQuery(listAllocationIpsOptions({ path }));
	const { data, isPending } = useQuery({
		...listAllocationsOptions({
			path,
			query: {
				ip,
				assigned: assigned === undefined ? undefined : assigned === "used",
				page,
				per_page: PER_PAGE,
			},
		}),
		placeholderData: keepPreviousData,
	});
	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({
				queryKey: listAllocationsQueryKey({ path }),
			}),
			queryClient.invalidateQueries({
				queryKey: listAllocationIpsQueryKey({ path }),
			}),
		]);
	const remove = useMutation({
		...deleteAllocationsMutation(),
		onSuccess: async ({ deleted }) => {
			toast.success(t("admin.allocations.deleted", { count: deleted }));
			setSelected(new Set());
			await refresh();
		},
	});

	const rows = data?.data ?? [];
	const selectable = rows.filter((row) => row.server_id == null);
	const allSelected =
		selectable.length > 0 && selectable.every((row) => selected.has(row.id));
	const toggle = (id: number, on: boolean) =>
		setSelected((current) => {
			const next = new Set(current);
			if (on) next.add(id);
			else next.delete(id);
			return next;
		});
	const filter = (changes: { ip?: string; assigned?: Assigned }) => {
		setSelected(new Set());
		void navigate({
			search: (prev) => ({ ...prev, ...changes, page: undefined }),
		});
	};

	const addButton = (
		<Button variant="primary" onClick={() => setAdding(true)}>
			<Plus />
			{t("admin.allocations.create")}
		</Button>
	);
	const empty = data?.total === 0 && !ip && !assigned;
	const ipItems = [
		{ value: "all", label: t("admin.allocations.allIps") },
		...(ips.data ?? []).map((value) => ({ value, label: value })),
	];
	const assignedItems = [
		{ value: "all", label: t("admin.allocations.all") },
		{ value: "free", label: t("admin.allocations.unassigned") },
		{ value: "used", label: t("admin.allocations.assigned") },
	];

	return (
		<div className="flex flex-col gap-4">
			{empty ? (
				<EmptyState
					icon={<Network />}
					title={t("admin.allocations.emptyTitle")}
					action={addButton}
				>
					{t("admin.allocations.emptyBody")}
				</EmptyState>
			) : (
				<>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="flex flex-wrap items-center gap-2">
							<Select
								items={ipItems}
								value={ip ?? "all"}
								onValueChange={(value) =>
									filter({
										ip: value === "all" ? undefined : (value as string),
									})
								}
							>
								<SelectTrigger
									aria-label={t("admin.allocations.ip")}
									className="h-8 w-48 font-mono text-xs"
								/>
								<SelectContent>
									{ipItems.map((item) => (
										<SelectItem key={item.value} value={item.value}>
											{item.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Select
								items={assignedItems}
								value={assigned ?? "all"}
								onValueChange={(value) =>
									filter({
										assigned: value === "all" ? undefined : (value as Assigned),
									})
								}
							>
								<SelectTrigger
									aria-label={t("admin.allocations.filter")}
									className="h-8 w-32"
								/>
								<SelectContent>
									{assignedItems.map((item) => (
										<SelectItem key={item.value} value={item.value}>
											{item.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="flex items-center gap-2">
							{selected.size > 0 ? (
								<Button
									variant="danger"
									onClick={() => setDeleting([...selected])}
								>
									<Trash2 />
									{t("admin.allocations.deleteSelected", {
										count: selected.size,
									})}
								</Button>
							) : null}
							{addButton}
						</div>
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
								{t("admin.allocations.noResults")}
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-0">
											<Checkbox
												aria-label={t("admin.allocations.selectAll")}
												checked={allSelected}
												indeterminate={!allSelected && selected.size > 0}
												disabled={selectable.length === 0}
												onCheckedChange={(on) =>
													setSelected(
														on
															? new Set(selectable.map((row) => row.id))
															: new Set(),
													)
												}
											/>
										</TableHead>
										<TableHead>{t("admin.allocations.ip")}</TableHead>
										<TableHead>{t("admin.allocations.port")}</TableHead>
										<TableHead>{t("admin.allocations.alias")}</TableHead>
										<TableHead>{t("admin.allocations.notes")}</TableHead>
										<TableHead>{t("admin.allocations.server")}</TableHead>
										<TableHead className="w-0" />
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.data.map((allocation) => {
										const used = allocation.server_id != null;
										return (
											<TableRow key={allocation.id}>
												<TableCell>
													<Checkbox
														aria-label={t("admin.allocations.select", {
															address: address(allocation),
														})}
														checked={selected.has(allocation.id)}
														disabled={used}
														onCheckedChange={(on) => toggle(allocation.id, on)}
													/>
												</TableCell>
												<TableCell className="font-mono text-xs">
													{allocation.ip}
												</TableCell>
												<TableCell className="font-mono text-xs tabular-nums">
													{allocation.port}
												</TableCell>
												<TableCell className="text-fg-muted">
													{allocation.ip_alias}
												</TableCell>
												<TableCell className="max-w-56 truncate text-fg-muted">
													{allocation.notes}
												</TableCell>
												<TableCell>
													<Badge variant={used ? "accent" : "neutral"}>
														{t(
															used
																? "admin.allocations.assigned"
																: "admin.allocations.unassigned",
														)}
													</Badge>
												</TableCell>
												<TableCell>
													<div className="flex justify-end gap-1">
														<Button
															variant="ghost"
															size="icon-sm"
															aria-label={t("common.edit")}
															onClick={() => setEditing(allocation)}
														>
															<Pencil />
														</Button>
														<Button
															variant="ghost"
															size="icon-sm"
															aria-label={t("common.delete")}
															disabled={used}
															onClick={() => setDeleting([allocation.id])}
														>
															<Trash2 />
														</Button>
													</div>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						)}
					</Card>
					{data ? (
						<Pagination page={data.current_page} lastPage={data.last_page} />
					) : null}
				</>
			)}

			<DialogPresence value={adding}>
				{() => (
					<AddAllocationsDialog
						nodeId={node.id}
						onClose={() => setAdding(false)}
						onAdded={refresh}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={editing}>
				{(editing) => (
					<EditAllocationDialog
						nodeId={node.id}
						allocation={editing}
						onClose={() => setEditing(null)}
						onSaved={refresh}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={(open) => !open && setDeleting(null)}
				title={t("admin.allocations.deleteTitle", {
					count: deleting?.length ?? 0,
				})}
				description={t("admin.allocations.deleteBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() =>
					deleting
						? remove.mutateAsync({ path, body: { ids: deleting } })
						: Promise.resolve()
				}
			/>
		</div>
	);
}

function AddAllocationsDialog({
	nodeId,
	onClose,
	onAdded,
}: {
	nodeId: number;
	onClose: () => void;
	onAdded: () => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [ip, setIp] = useState("");
	const [alias, setAlias] = useState("");
	const [ports, setPorts] = useState("");
	const errors = useServerErrors();
	const create = useMutation(createAllocationsMutation());
	const portsError =
		errors.message("ports") ??
		Object.entries(errors.errors).find(([field]) =>
			field.startsWith("ports."),
		)?.[1][0];

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							const { created } = await create.mutateAsync({
								path: { node: nodeId },
								body: {
									ip: ip.trim(),
									ip_alias: alias.trim() || null,
									ports: ports.split(/[\s,]+/).filter(Boolean),
								},
							});
							await onAdded();
							if (created === 0) toast.info(t("admin.allocations.createdNone"));
							else
								toast.success(
									t("admin.allocations.created", { count: created }),
								);
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{t("admin.allocations.createTitle")}</DialogTitle>
						<DialogDescription>
							{t("admin.allocations.description")}
						</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.allocations.ip")}
							htmlFor="ip"
							error={errors.message("ip")}
							hint={t("admin.allocations.ipHint")}
						>
							<Input
								{...describedBy("ip", errors.message("ip"), true)}
								autoFocus
								spellCheck={false}
								className="font-mono"
								placeholder="192.0.2.10"
								value={ip}
								onChange={(e) => setIp(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.allocations.ports")}
							htmlFor="ports"
							error={portsError}
							hint={t("admin.allocations.portsHint")}
						>
							<Textarea
								{...describedBy("ports", portsError, true)}
								rows={2}
								spellCheck={false}
								className="font-mono text-xs"
								placeholder="25565, 25566-25575"
								value={ports}
								onChange={(e) => setPorts(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.allocations.alias")}
							htmlFor="ip_alias"
							error={errors.message("ip_alias")}
							hint={t("admin.allocations.aliasHint")}
						>
							<Input
								{...describedBy("ip_alias", errors.message("ip_alias"), true)}
								spellCheck={false}
								value={alias}
								onChange={(e) => setAlias(e.target.value)}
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
							disabled={create.isPending || !ip.trim() || !ports.trim()}
						>
							{t("admin.allocations.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function EditAllocationDialog({
	nodeId,
	allocation,
	onClose,
	onSaved,
}: {
	nodeId: number;
	allocation: AllocationResource;
	onClose: () => void;
	onSaved: () => Promise<unknown>;
}) {
	const { t } = useTranslation();
	const [alias, setAlias] = useState(allocation.ip_alias ?? "");
	const [notes, setNotes] = useState(allocation.notes ?? "");
	const errors = useServerErrors();
	const update = useMutation(updateAllocationMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						try {
							await update.mutateAsync({
								path: { node: nodeId, allocation: allocation.id },
								body: {
									ip_alias: alias.trim() || null,
									notes: notes.trim() || null,
								},
							});
							await onSaved();
							toast.success(t("admin.allocations.saved"));
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{t("admin.allocations.editTitle", {
								address: address(allocation),
							})}
						</DialogTitle>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.allocations.alias")}
							htmlFor="ip_alias"
							error={errors.message("ip_alias")}
							hint={t("admin.allocations.aliasHint")}
						>
							<Input
								{...describedBy("ip_alias", errors.message("ip_alias"), true)}
								autoFocus
								spellCheck={false}
								value={alias}
								onChange={(e) => setAlias(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.allocations.notes")}
							htmlFor="notes"
							error={errors.message("notes")}
						>
							<Textarea
								{...describedBy("notes", errors.message("notes"))}
								rows={3}
								value={notes}
								onChange={(e) => setNotes(e.target.value)}
							/>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button type="submit" variant="primary" disabled={update.isPending}>
							{t("common.save")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createTagMutation,
	deleteTagMutation,
	listTagsOptions,
	listTagsQueryKey,
	updateTagMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { TagResource } from "#/api/generated/types.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { TagBadge } from "#/components/admin/tag-badge";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/tags")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(listTagsOptions());
	},
	component: TagsPage,
});

function TagsPage() {
	const { t } = useTranslation();
	const { data: tags } = useSuspenseQuery(listTagsOptions());
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState<TagResource | "new" | null>(null);
	const [deleting, setDeleting] = useState<TagResource | null>(null);
	const remove = useMutation({
		...deleteTagMutation(),
		onSuccess: () => {
			toast.success(t("admin.tags.deleted"));
			return queryClient.invalidateQueries({ queryKey: listTagsQueryKey() });
		},
	});

	const canManage = useAdminAccess().can("eggs", "write");
	const createButton = canManage && (
		<Button variant="primary" onClick={() => setEditing("new")}>
			<Plus />
			{t("admin.tags.create")}
		</Button>
	);

	return (
		<Page className="max-w-4xl">
			<PageHeader
				title={t("admin.tags.title")}
				description={t("admin.tags.description")}
				actions={tags.length > 0 ? createButton : null}
			/>
			{tags.length === 0 ? (
				<EmptyState
					icon={<Tags />}
					title={t("admin.tags.emptyTitle")}
					action={createButton}
				>
					{t("admin.tags.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("admin.tags.name")}</TableHead>
								<TableHead>{t("admin.tags.slug")}</TableHead>
								<TableHead className="text-right">
									{t("admin.tags.eggs")}
								</TableHead>
								<TableHead className="w-0" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{tags.map((tag) => (
								<TableRow key={tag.id}>
									<TableCell>
										<TagBadge tag={tag} />
									</TableCell>
									<TableCell className="font-mono text-xs text-fg-muted">
										{tag.slug}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										<Link
											to="/admin/eggs"
											search={{ tag: tag.slug }}
											className="hover:underline"
										>
											{tag.eggs_count}
										</Link>
									</TableCell>
									<TableCell>
										<div className="flex justify-end gap-1">
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label={t("common.edit")}
												onClick={() => setEditing(tag)}
											>
												<Pencil />
											</Button>
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label={t("common.delete")}
												onClick={() => setDeleting(tag)}
											>
												<Trash2 />
											</Button>
										</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Card>
			)}

			<DialogPresence value={editing}>
				{(editing) => (
					<TagDialog
						tag={editing === "new" ? null : editing}
						onClose={() => setEditing(null)}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={(open) => !open && setDeleting(null)}
				title={t("admin.tags.deleteTitle", { name: deleting?.name ?? "" })}
				description={t("admin.tags.deleteBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() =>
					deleting
						? remove.mutateAsync({ path: { tag: deleting.id } })
						: Promise.resolve()
				}
			/>
		</Page>
	);
}

const HEX = /^#[0-9a-f]{6}$/i;

function TagDialog({
	tag,
	onClose,
}: {
	tag: TagResource | null;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [name, setName] = useState(tag?.name ?? "");
	const [color, setColor] = useState(tag?.color ?? "");
	const errors = useServerErrors();
	const create = useMutation(createTagMutation());
	const update = useMutation(updateTagMutation());

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						const body = { name, color: color.trim() || null };
						try {
							if (tag)
								await update.mutateAsync({ path: { tag: tag.id }, body });
							else await create.mutateAsync({ body });
							await queryClient.invalidateQueries({
								queryKey: listTagsQueryKey(),
							});
							toast.success(t(tag ? "admin.tags.saved" : "admin.tags.created"));
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{tag
								? t("admin.tags.editTitle", { name: tag.name })
								: t("admin.tags.createTitle")}
						</DialogTitle>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<FormField
							label={t("admin.tags.name")}
							htmlFor="name"
							error={errors.message("name")}
						>
							<Input
								{...describedBy("name", errors.message("name"))}
								autoFocus
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</FormField>
						<FormField
							label={t("admin.tags.color")}
							htmlFor="color"
							error={errors.message("color")}
							hint={t("admin.tags.colorHint")}
						>
							<div className="flex items-center gap-2">
								<input
									type="color"
									aria-label={t("admin.tags.pickColor")}
									className="h-8 w-10 cursor-pointer rounded-md border border-border bg-surface p-0.5"
									value={HEX.test(color) ? color : "#64748b"}
									onChange={(e) => setColor(e.target.value)}
								/>
								<Input
									{...describedBy("color", errors.message("color"), true)}
									spellCheck={false}
									className="font-mono"
									placeholder="#22c55e"
									value={color}
									onChange={(e) => setColor(e.target.value)}
								/>
							</div>
						</FormField>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={create.isPending || update.isPending || !name.trim()}
						>
							{t("common.save")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

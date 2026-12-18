import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2, UserCog } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createRoleMutation,
	deleteRoleMutation,
	listRolesOptions,
	listRolesQueryKey,
	listUsersQueryKey,
	updateRoleMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	Access,
	AdminPermissions,
	RoleResource,
} from "#/api/generated/types.gen";
import { AccessPicker, accessLevels } from "#/components/admin/access-picker";
import { Toggle } from "#/components/admin/toggle";
import { ConfirmDialog } from "#/components/confirm-dialog";
import {
	describedBy,
	FormField,
	useServerErrors,
} from "#/components/form/field";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/roles")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(listRolesOptions());
	},
	component: RolesPage,
});

const areas = [
	"users",
	"servers",
	"nodes",
	"locations",
	"eggs",
	"mounts",
	"database_hosts",
	"settings",
] as const;
type Area = (typeof areas)[number];

const noPermissions: Required<AdminPermissions> = {
	users: "none",
	servers: "none",
	nodes: "none",
	locations: "none",
	eggs: "none",
	mounts: "none",
	database_hosts: "none",
	settings: "none",
	access_servers: false,
};

/** Editing `null` makes a new role. */
type Editing = RoleResource | null;

function RolesPage() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { data: roles } = useSuspenseQuery(listRolesOptions());
	const [editing, setEditing] = useState<Editing | undefined>(undefined);
	const [deleting, setDeleting] = useState<RoleResource | null>(null);
	const remove = useMutation({
		...deleteRoleMutation(),
		onSuccess: async () => {
			toast.success(t("admin.roles.deleted"));
			setDeleting(null);
			await queryClient.invalidateQueries({ queryKey: listRolesQueryKey() });
			await queryClient.invalidateQueries({ queryKey: listUsersQueryKey() });
		},
	});

	const createButton = (
		<Button variant="primary" onClick={() => setEditing(null)}>
			<Plus />
			{t("admin.roles.create")}
		</Button>
	);

	return (
		<Page>
			<PageHeader
				title={t("admin.roles.title")}
				description={t("admin.roles.description")}
				actions={roles.length > 0 ? createButton : null}
			/>
			{roles.length === 0 ? (
				<EmptyState
					icon={<UserCog />}
					title={t("admin.roles.emptyTitle")}
					action={createButton}
				>
					{t("admin.roles.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("admin.roles.name")}</TableHead>
								<TableHead>{t("admin.roles.allows")}</TableHead>
								<TableHead className="text-right">
									{t("admin.roles.users")}
								</TableHead>
								<TableHead className="w-0" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{roles.map((role) => (
								<TableRow key={role.id}>
									<TableCell>
										<div className="font-medium">{role.name}</div>
										{role.description ? (
											<div className="text-xs text-fg-muted">
												{role.description}
											</div>
										) : null}
									</TableCell>
									<TableCell>
										<PermissionSummary permissions={role.permissions} />
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{role.users_count}
									</TableCell>
									<TableCell>
										<div className="flex justify-end gap-1">
											<Button
												variant="ghost"
												size="icon"
												aria-label={t("admin.roles.edit", { name: role.name })}
												onClick={() => setEditing(role)}
											>
												<Pencil />
											</Button>
											<Button
												variant="ghost"
												size="icon"
												aria-label={t("admin.roles.delete", {
													name: role.name,
												})}
												onClick={() => setDeleting(role)}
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

			<DialogPresence value={editing === undefined ? null : { role: editing }}>
				{({ role }) => (
					<RoleDialog role={role} onClose={() => setEditing(undefined)} />
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting !== null}
				onOpenChange={(open) => !open && setDeleting(null)}
				title={t("admin.roles.deleteTitle", { name: deleting?.name ?? "" })}
				description={t("admin.roles.deleteBody", {
					count: deleting?.users_count ?? 0,
				})}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() =>
					deleting
						? remove.mutateAsync({ path: { admin_role: deleting.id } })
						: Promise.resolve()
				}
			/>
		</Page>
	);
}

function PermissionSummary({ permissions }: { permissions: AdminPermissions }) {
	const { t } = useTranslation();
	const manage = areas.filter((area) => permissions[area] === "write");
	const read = areas.filter((area) => permissions[area] === "read");
	const label = (list: readonly Area[]) =>
		list.map((area) => t(`admin.roles.areas.${area}`)).join(", ");

	if (manage.length === 0 && read.length === 0 && !permissions.access_servers) {
		return (
			<span className="text-xs text-fg-subtle">{t("admin.roles.nothing")}</span>
		);
	}
	return (
		<div className="flex flex-col gap-1 text-xs text-fg-muted">
			{manage.length > 0 ? (
				<span>
					<span className="font-medium text-fg">
						{t("admin.roles.levels.write")}:
					</span>{" "}
					{label(manage)}
				</span>
			) : null}
			{read.length > 0 ? (
				<span>
					<span className="font-medium text-fg">
						{t("admin.roles.levels.read")}:
					</span>{" "}
					{label(read)}
				</span>
			) : null}
			{permissions.access_servers ? (
				<span>
					<Badge variant="warning">{t("admin.roles.opensServers")}</Badge>
				</span>
			) : null}
		</div>
	);
}

function RoleDialog({
	role,
	onClose,
}: {
	role: RoleResource | null;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [name, setName] = useState(role?.name ?? "");
	const [description, setDescription] = useState(role?.description ?? "");
	const [permissions, setPermissions] = useState<Required<AdminPermissions>>({
		...noPermissions,
		...role?.permissions,
	});
	const errors = useServerErrors();
	const create = useMutation(createRoleMutation());
	const update = useMutation(updateRoleMutation());
	const pending = create.isPending || update.isPending;
	const levelLabels = {
		none: t("admin.roles.levels.none"),
		read: t("admin.roles.levels.read"),
		write: t("admin.roles.levels.write"),
	};
	const setAll = (access: Access) =>
		setPermissions((current) => ({
			...current,
			...Object.fromEntries(areas.map((area) => [area, access])),
		}));

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="w-[min(36rem,calc(100vw-2rem))]">
				<form
					noValidate
					className="flex min-h-0 flex-col"
					onSubmit={async (event) => {
						event.preventDefault();
						errors.clear();
						const body = {
							name: name.trim(),
							description: description.trim() || null,
							permissions,
						};
						try {
							if (role) {
								await update.mutateAsync({
									path: { admin_role: role.id },
									body,
								});
							} else {
								await create.mutateAsync({ body });
							}
							await queryClient.invalidateQueries({
								queryKey: listRolesQueryKey(),
							});
							await queryClient.invalidateQueries({
								queryKey: listUsersQueryKey(),
							});
							toast.success(
								role ? t("admin.roles.saved") : t("admin.roles.created"),
							);
							onClose();
						} catch (error) {
							if (!errors.capture(error)) throw error;
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>
							{role ? t("admin.roles.editTitle") : t("admin.roles.createTitle")}
						</DialogTitle>
						<DialogDescription>{t("admin.roles.dialogBody")}</DialogDescription>
					</DialogHeader>
					<DialogBody className="flex flex-col gap-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<FormField
								label={t("admin.roles.name")}
								htmlFor="role_name"
								error={errors.message("name")}
							>
								<Input
									{...describedBy("role_name", errors.message("name"))}
									autoFocus
									maxLength={64}
									placeholder={t("admin.roles.namePlaceholder")}
									value={name}
									onChange={(e) => setName(e.target.value)}
								/>
							</FormField>
							<FormField
								label={t("admin.roles.descriptionLabel")}
								htmlFor="role_description"
								error={errors.message("description")}
							>
								<Input
									{...describedBy(
										"role_description",
										errors.message("description"),
									)}
									maxLength={191}
									value={description}
									onChange={(e) => setDescription(e.target.value)}
								/>
							</FormField>
						</div>
						<fieldset className="flex flex-col gap-2">
							<div className="flex items-center justify-between gap-3">
								<legend className="text-sm font-medium">
									{t("admin.roles.permissions")}
								</legend>
								<div className="flex gap-1">
									{accessLevels.map((level) => (
										<Button
											key={level}
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => setAll(level)}
										>
											{t(`admin.roles.all.${level}`)}
										</Button>
									))}
								</div>
							</div>
							<div className="divide-y divide-border rounded-lg border border-border">
								{areas.map((area) => (
									<div
										key={area}
										className="flex items-center justify-between gap-3 px-3 py-2"
									>
										<div className="flex flex-col">
											<span className="text-sm" id={`area_${area}`}>
												{t(`admin.roles.areas.${area}`)}
											</span>
											<span className="text-xs text-fg-subtle">
												{t(`admin.roles.areaHints.${area}`)}
											</span>
										</div>
										<AccessPicker
											labels={levelLabels}
											name={`area_${area}_access`}
											labelledBy={`area_${area}`}
											value={permissions[area]}
											onChange={(access) =>
												setPermissions((current) => ({
													...current,
													[area]: access,
												}))
											}
										/>
									</div>
								))}
							</div>
							<p className="text-xs text-fg-subtle">
								{t("admin.roles.rootOnly")}
							</p>
						</fieldset>
						<Toggle
							id="access_servers"
							label={t("admin.roles.accessServers")}
							hint={t("admin.roles.accessServersHint")}
							checked={permissions.access_servers}
							onChange={(checked) =>
								setPermissions((current) => ({
									...current,
									access_servers: checked,
								}))
							}
						/>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							variant="primary"
							disabled={pending || name.trim() === ""}
						>
							{role ? t("common.save") : t("admin.roles.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

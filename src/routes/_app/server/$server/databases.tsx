import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	Database,
	Eye,
	KeyRound,
	MoreHorizontal,
	Plus,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createMyServerDatabaseMutation,
	deleteMyServerDatabaseMutation,
	listMyServerDatabasesOptions,
	listMyServerDatabasesQueryKey,
	rotateMyServerDatabasePasswordMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerDatabase } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { endpoint } from "#/components/server/databases/connection";
import { CreateDatabaseDialog } from "#/components/server/databases/create-dialog";
import { DatabaseDetailsDialog } from "#/components/server/databases/details-dialog";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { formatDateTime, formatRelative } from "#/lib/format";

export const Route = createFileRoute("/_app/server/$server/databases")({
	component: DatabasesPage,
});

type Dialog =
	| { kind: "create" }
	| { kind: "details"; id: number }
	| { kind: "rotate"; database: ServerDatabase }
	| { kind: "delete"; database: ServerDatabase };

function DatabasesPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const listKey = listMyServerDatabasesQueryKey({ path });
	const {
		data: databases,
		isError,
		error,
	} = useQuery(listMyServerDatabasesOptions({ path }));
	const [dialog, setDialog] = useState<Dialog | null>(null);
	const refresh = () => queryClient.invalidateQueries({ queryKey: listKey });

	const create = useMutation({
		...createMyServerDatabaseMutation(),
		onSuccess: async (database) => {
			await refresh();
			toast.success(t("server.databases.created", { name: database.name }));
		},
	});
	const rotate = useMutation({
		...rotateMyServerDatabasePasswordMutation(),
		onSuccess: async (database) => {
			await refresh();
			toast.success(t("server.databases.rotated"));
			setDialog({ kind: "details", id: database.id });
		},
	});
	const remove = useMutation({
		...deleteMyServerDatabaseMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.databases.deleted"));
		},
	});

	const limit = server.feature_limits.databases;
	const used = databases?.length;
	const full = used !== undefined && used >= limit;
	const createButton =
		can(server, "database.create") && limit > 0 ? (
			<Button
				variant="primary"
				disabled={full}
				title={full ? t("server.databases.atLimit") : undefined}
				onClick={() => setDialog({ kind: "create" })}
			>
				<Plus />
				{t("server.databases.create")}
			</Button>
		) : null;
	// Read from the list so a rotated password shows straight away.
	const details =
		dialog?.kind === "details"
			? databases?.find((database) => database.id === dialog.id)
			: undefined;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.databases.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{t("server.databases.body")}
						{limit > 0 && used !== undefined ? (
							<> {t("server.databases.usage", { used, limit })}</>
						) : null}
					</p>
				</div>
				{databases && databases.length > 0 ? createButton : null}
			</div>

			{full &&
			databases &&
			databases.length > 0 &&
			can(server, "database.create") ? (
				<p className="text-sm text-fg-muted">{t("server.databases.atLimit")}</p>
			) : null}

			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !databases ? (
				<Skeleton className="h-32" />
			) : databases.length === 0 ? (
				<EmptyState
					icon={<Database />}
					title={t("server.databases.emptyTitle")}
					action={createButton}
				>
					{limit > 0
						? t("server.databases.emptyBody")
						: t("server.databases.noDatabases")}
				</EmptyState>
			) : (
				<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
					{databases.map((database) => (
						<DatabaseRow
							key={database.id}
							database={database}
							canRotate={can(server, "database.update")}
							canDelete={can(server, "database.delete")}
							onDetails={() => setDialog({ kind: "details", id: database.id })}
							onRotate={() => setDialog({ kind: "rotate", database })}
							onDelete={() => setDialog({ kind: "delete", database })}
						/>
					))}
				</ul>
			)}

			<DialogPresence value={dialog?.kind === "create" ? dialog : null}>
				{() => (
					<CreateDatabaseDialog
						onClose={() => setDialog(null)}
						onSubmit={(body) => create.mutateAsync({ path, body })}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={details}>
				{(details) => (
					<DatabaseDetailsDialog
						database={details}
						onClose={() => setDialog(null)}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={dialog?.kind === "rotate"}
				// A rotation opens the details with the new password, which this mustn't close.
				onOpenChange={(open) =>
					!open &&
					setDialog((current) => (current?.kind === "rotate" ? null : current))
				}
				title={t("server.databases.rotateTitle", {
					name: dialog?.kind === "rotate" ? dialog.database.name : "",
				})}
				description={t("server.databases.rotateBody")}
				confirmLabel={t("server.databases.rotate")}
				pending={rotate.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "rotate") {
						await rotate.mutateAsync({
							path: { ...path, database: dialog.database.id },
						});
					}
				}}
			/>
			<ConfirmDialog
				open={dialog?.kind === "delete"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.databases.deleteTitle", {
					name: dialog?.kind === "delete" ? dialog.database.name : "",
				})}
				description={t("server.databases.deleteBody")}
				confirmLabel={t("server.databases.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "delete") {
						await remove.mutateAsync({
							path: { ...path, database: dialog.database.id },
						});
					}
				}}
			/>
		</div>
	);
}

function DatabaseRow({
	database,
	canRotate,
	canDelete,
	onDetails,
	onRotate,
	onDelete,
}: {
	database: ServerDatabase;
	canRotate: boolean;
	canDelete: boolean;
	onDetails: () => void;
	onRotate: () => void;
	onDelete: () => void;
}) {
	const { t } = useTranslation();

	return (
		<li className="flex items-center gap-3 px-4 py-3">
			<span
				aria-hidden
				className="flex size-8 shrink-0 items-center justify-center rounded-md bg-active text-fg-muted [&_svg]:size-4"
			>
				<Database />
			</span>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="truncate text-sm font-medium text-fg">
					{database.name}
				</span>
				<span className="flex flex-wrap gap-x-2 text-xs text-fg-muted">
					<span className="font-mono">{endpoint(database)}</span>
					<span>
						{t("server.databases.user", { username: database.username })}
					</span>
					{database.remote !== "%" ? (
						<span>
							{t("server.databases.from", { remote: database.remote })}
						</span>
					) : null}
					<time
						className="hidden sm:inline"
						dateTime={database.created_at}
						title={formatDateTime(database.created_at)}
					>
						{t("server.databases.createdAt", {
							date: formatRelative(database.created_at),
						})}
					</time>
				</span>
			</div>
			<Button variant="secondary" size="sm" onClick={onDetails}>
				<Eye />
				{t("server.databases.details")}
			</Button>
			{canRotate || canDelete ? (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("server.databases.actionsFor", {
									name: database.name,
								})}
							/>
						}
					>
						<MoreHorizontal />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="min-w-48">
						{canRotate ? (
							<DropdownMenuItem onClick={onRotate}>
								<KeyRound />
								{t("server.databases.rotate")}
							</DropdownMenuItem>
						) : null}
						{canRotate && canDelete ? <DropdownMenuSeparator /> : null}
						{canDelete ? (
							<DropdownMenuItem
								onClick={onDelete}
								className="text-danger data-highlighted:text-danger [&_svg]:text-danger"
							>
								<Trash2 />
								{t("server.databases.delete")}
							</DropdownMenuItem>
						) : null}
					</DropdownMenuContent>
				</DropdownMenu>
			) : (
				<span className="size-7" />
			)}
		</li>
	);
}

import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteDatabaseHostMutation,
	getDatabaseHostOptions,
	getDatabaseHostQueryKey,
	listDatabaseHostsQueryKey,
	updateDatabaseHostMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { SettingsSection } from "#/components/account/section";
import {
	DatabaseHostForm,
	databaseHostInput,
} from "#/components/admin/database-host-form";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/database-hosts/$hostId")({
	params: {
		parse: ({ hostId }) => ({ hostId: Number(hostId) }),
		stringify: ({ hostId }) => ({ hostId: String(hostId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getDatabaseHostOptions({ path: { database_host: params.hostId } }),
		);
	},
	component: DatabaseHostPage,
});

function DatabaseHostPage() {
	const { t } = useTranslation();
	const { hostId } = Route.useParams();
	const path = { database_host: hostId };
	const hostKey = getDatabaseHostQueryKey({ path });
	const { data: host } = useSuspenseQuery(getDatabaseHostOptions({ path }));
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [deleting, setDeleting] = useState(false);
	// Saving clears the password field, so the form starts over.
	const [saves, setSaves] = useState(0);
	const update = useMutation(updateDatabaseHostMutation());
	const remove = useMutation({
		...deleteDatabaseHostMutation(),
		onSuccess: async () => {
			toast.success(t("admin.databaseHosts.deleted"));
			queryClient.removeQueries({ queryKey: hostKey });
			await queryClient.invalidateQueries({
				queryKey: listDatabaseHostsQueryKey(),
			});
			await navigate({ to: "/admin/database-hosts" });
		},
	});
	const inUse = host.databases.length > 0;

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<Link
				to="/admin/database-hosts"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.databaseHosts.back")}
			</Link>
			<PageHeader
				title={host.name}
				description={
					<span className="font-mono text-xs">
						{host.username}@{host.host}:{host.port}
					</span>
				}
			/>
			<div className="flex flex-col gap-6">
				<SettingsSection
					title={t("admin.databaseHosts.settings")}
					description={t("admin.databaseHosts.settingsBody")}
				>
					<DatabaseHostForm
						key={saves}
						editing
						initial={databaseHostInput(host)}
						submitLabel={t("common.save")}
						onSubmit={async (body) => {
							const next = await update.mutateAsync({ path, body });
							queryClient.setQueryData(hostKey, next);
							await queryClient.invalidateQueries({
								queryKey: listDatabaseHostsQueryKey(),
							});
							setSaves((count) => count + 1);
							toast.success(t("admin.databaseHosts.saved"));
						}}
					/>
				</SettingsSection>
				<SettingsSection
					title={t("admin.databaseHosts.databasesTitle")}
					description={t("admin.databaseHosts.databasesBody")}
				>
					{inUse ? (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>{t("admin.databaseHosts.database")}</TableHead>
									<TableHead>{t("admin.databaseHosts.remote")}</TableHead>
									<TableHead>{t("admin.databaseHosts.server")}</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{host.databases.map((database) => (
									<TableRow key={database.id}>
										<TableCell className="font-mono text-xs">
											{database.name}
										</TableCell>
										<TableCell className="font-mono text-xs text-fg-muted">
											{database.remote}
										</TableCell>
										<TableCell>
											<Link
												to="/admin/servers/$serverId"
												params={{ serverId: database.server.id }}
												className="hover:underline"
											>
												{database.server.name}
											</Link>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					) : (
						<p className="text-sm text-fg-muted">
							{t("admin.databaseHosts.noDatabases")}
						</p>
					)}
				</SettingsSection>
				<SettingsSection
					title={t("admin.databaseHosts.deleteTitle")}
					description={
						inUse
							? t("admin.databaseHosts.deleteInUse")
							: t("admin.databaseHosts.deleteBody")
					}
				>
					<Button
						variant="danger"
						disabled={inUse}
						onClick={() => setDeleting(true)}
					>
						{t("common.delete")}
					</Button>
				</SettingsSection>
			</div>

			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={t("admin.databaseHosts.deleteConfirmTitle", { name: host.name })}
				description={t("admin.databaseHosts.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path })}
			/>
		</Page>
	);
}

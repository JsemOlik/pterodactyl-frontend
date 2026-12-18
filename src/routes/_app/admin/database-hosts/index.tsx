import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Database, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listDatabaseHostsOptions } from "#/api/generated/@tanstack/react-query.gen";
import { useAdminAccess } from "#/api/use-admin-access";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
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

export const Route = createFileRoute("/_app/admin/database-hosts/")({
	component: DatabaseHostsPage,
});

function DatabaseHostsPage() {
	const { t } = useTranslation();
	const { data: hosts, isError, error } = useQuery(listDatabaseHostsOptions());

	const canManage = useAdminAccess().can("database_hosts", "write");
	const createButton = canManage && (
		<Link
			to="/admin/database-hosts/new"
			className={buttonVariants({ variant: "primary" })}
		>
			<Plus />
			{t("admin.databaseHosts.create")}
		</Link>
	);
	const empty = hosts?.length === 0;

	return (
		<Page>
			<PageHeader
				title={t("admin.databaseHosts.title")}
				description={t("admin.databaseHosts.description")}
				actions={empty ? null : createButton}
			/>
			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : empty ? (
				<EmptyState
					icon={<Database />}
					title={t("admin.databaseHosts.emptyTitle")}
					action={createButton}
				>
					{t("admin.databaseHosts.emptyBody")}
				</EmptyState>
			) : (
				<Card>
					{!hosts ? (
						<div className="flex flex-col gap-2 p-4">
							<Skeleton className="h-6" />
							<Skeleton className="h-6" />
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>{t("admin.databaseHosts.name")}</TableHead>
									<TableHead>{t("admin.databaseHosts.address")}</TableHead>
									<TableHead>{t("admin.databaseHosts.username")}</TableHead>
									<TableHead>{t("admin.databaseHosts.node")}</TableHead>
									<TableHead className="text-right">
										{t("admin.databaseHosts.databases")}
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{hosts.map((host) => (
									<TableRow key={host.id}>
										<TableCell>
											<Link
												to="/admin/database-hosts/$hostId"
												params={{ hostId: host.id }}
												className="font-medium hover:underline"
											>
												{host.name}
											</Link>
										</TableCell>
										<TableCell className="font-mono text-xs text-fg-muted">
											{host.host}:{host.port}
										</TableCell>
										<TableCell className="font-mono text-xs text-fg-muted">
											{host.username}
										</TableCell>
										<TableCell className="text-fg-muted">
											{host.node?.name ?? t("admin.databaseHosts.anyNode")}
										</TableCell>
										<TableCell className="text-right tabular-nums">
											{host.databases_count}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</Card>
			)}
		</Page>
	);
}

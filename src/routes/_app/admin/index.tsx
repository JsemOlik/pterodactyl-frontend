import {
	createFileRoute,
	Link,
	type LinkOptions,
} from "@tanstack/react-router";
import {
	Boxes,
	Database,
	Egg,
	FolderSymlink,
	MapPin,
	Plug,
	Server,
	Settings,
	Tags,
	UserCog,
	Users,
} from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { type AdminArea, useAdminAccess } from "#/api/use-admin-access";
import { Page, PageHeader } from "#/components/shell/page";
import { Card } from "#/components/ui/card";

export const Route = createFileRoute("/_app/admin/")({
	component: AdminPage,
});

function AdminPage() {
	const { t } = useTranslation();
	return (
		<Page>
			<PageHeader
				title={t("admin.title")}
				description={t("admin.description")}
			/>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<Section
					to="/admin/users"
					area="users"
					icon={<Users />}
					title={t("admin.overview.users")}
					body={t("admin.overview.usersBody")}
				/>
				<Section
					to="/admin/servers"
					area="servers"
					icon={<Boxes />}
					title={t("admin.overview.servers")}
					body={t("admin.overview.serversBody")}
				/>
				<Section
					to="/admin/nodes"
					area="nodes"
					icon={<Server />}
					title={t("admin.overview.nodes")}
					body={t("admin.overview.nodesBody")}
				/>
				<Section
					to="/admin/locations"
					area="locations"
					icon={<MapPin />}
					title={t("admin.overview.locations")}
					body={t("admin.overview.locationsBody")}
				/>
				<Section
					to="/admin/eggs"
					area="eggs"
					icon={<Egg />}
					title={t("admin.overview.eggs")}
					body={t("admin.overview.eggsBody")}
				/>
				<Section
					to="/admin/tags"
					area="eggs"
					icon={<Tags />}
					title={t("admin.overview.tags")}
					body={t("admin.overview.tagsBody")}
				/>
				<Section
					to="/admin/mounts"
					area="mounts"
					icon={<FolderSymlink />}
					title={t("admin.overview.mounts")}
					body={t("admin.overview.mountsBody")}
				/>
				<Section
					to="/admin/database-hosts"
					area="database_hosts"
					icon={<Database />}
					title={t("admin.overview.databaseHosts")}
					body={t("admin.overview.databaseHostsBody")}
				/>
				<Section
					to="/admin/roles"
					area="root"
					icon={<UserCog />}
					title={t("admin.overview.roles")}
					body={t("admin.overview.rolesBody")}
				/>
				<Section
					to="/admin/application-keys"
					area="root"
					icon={<Plug />}
					title={t("admin.overview.applicationKeys")}
					body={t("admin.overview.applicationKeysBody")}
				/>
				<Section
					to="/admin/settings"
					area="settings"
					icon={<Settings />}
					title={t("admin.overview.settings")}
					body={t("admin.overview.settingsBody")}
				/>
			</div>
		</Page>
	);
}

function Section({
	to,
	area,
	icon,
	title,
	body,
}: {
	to: LinkOptions["to"];
	area: AdminArea;
	icon: React.ReactNode;
	title: string;
	body: string;
}) {
	const admin = useAdminAccess();
	if (!admin.can(area)) return null;
	return (
		<Link
			to={to}
			className="group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<Card className="flex h-full gap-3 p-4 transition-colors group-hover:bg-surface-sunken">
				<div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-fg-subtle [&_svg]:size-4">
					{icon}
				</div>
				<div className="flex flex-col gap-0.5">
					<h2 className="text-sm font-semibold text-fg">{title}</h2>
					<p className="text-sm text-fg-muted">{body}</p>
				</div>
			</Card>
		</Link>
	);
}

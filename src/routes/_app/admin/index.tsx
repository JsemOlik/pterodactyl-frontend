import {
	createFileRoute,
	Link,
	type LinkOptions,
} from "@tanstack/react-router";
import {
	Egg,
	FolderSymlink,
	MapPin,
	Plug,
	Server,
	Settings,
	Tags,
	Users,
} from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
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
					icon={<Users />}
					title={t("admin.overview.users")}
					body={t("admin.overview.usersBody")}
				/>
				<Section
					to="/admin/nodes"
					icon={<Server />}
					title={t("admin.overview.nodes")}
					body={t("admin.overview.nodesBody")}
				/>
				<Section
					to="/admin/locations"
					icon={<MapPin />}
					title={t("admin.overview.locations")}
					body={t("admin.overview.locationsBody")}
				/>
				<Section
					to="/admin/eggs"
					icon={<Egg />}
					title={t("admin.overview.eggs")}
					body={t("admin.overview.eggsBody")}
				/>
				<Section
					to="/admin/tags"
					icon={<Tags />}
					title={t("admin.overview.tags")}
					body={t("admin.overview.tagsBody")}
				/>
				<Section
					to="/admin/mounts"
					icon={<FolderSymlink />}
					title={t("admin.overview.mounts")}
					body={t("admin.overview.mountsBody")}
				/>
				<Section
					to="/admin/application-keys"
					icon={<Plug />}
					title={t("admin.overview.applicationKeys")}
					body={t("admin.overview.applicationKeysBody")}
				/>
				<Section
					to="/admin/settings"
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
	icon,
	title,
	body,
}: {
	to: LinkOptions["to"];
	icon: React.ReactNode;
	title: string;
	body: string;
}) {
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

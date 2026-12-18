import {
	createFileRoute,
	Outlet,
	redirect,
	useLocation,
} from "@tanstack/react-router";
import { Eye, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AdminArea, useAdminAccess } from "#/api/use-admin-access";
import { EmptyState, Page } from "#/components/shell/page";

// The backend enforces all of this too; here it just avoids showing pages whose requests would be refused.
export const Route = createFileRoute("/_app/admin")({
	beforeLoad: ({ context }) => {
		if (!context.account.root_admin && !context.account.admin) {
			throw redirect({ to: "/" });
		}
	},
	component: AdminLayout,
});

/** Which area each admin page belongs to, by its first path segment. */
const areas: Record<string, AdminArea> = {
	users: "users",
	servers: "servers",
	nodes: "nodes",
	locations: "locations",
	eggs: "eggs",
	tags: "eggs",
	mounts: "mounts",
	"database-hosts": "database_hosts",
	settings: "settings",
	roles: "root",
	"application-keys": "root",
};

function areaOf(pathname: string): AdminArea | undefined {
	const segment = pathname.split("/")[2];
	return segment ? areas[segment] : undefined;
}

function AdminLayout() {
	const { t } = useTranslation();
	const admin = useAdminAccess();
	const area = areaOf(useLocation({ select: (location) => location.pathname }));

	if (area && !admin.can(area)) {
		return (
			<Page>
				<EmptyState icon={<Lock />} title={t("admin.noAccessTitle")}>
					{t("admin.noAccessBody")}
				</EmptyState>
			</Page>
		);
	}
	if (area && !admin.can(area, "write")) {
		return (
			<>
				<div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8 2xl:max-w-[88rem]">
					<p className="flex items-center gap-2 rounded-lg border border-border bg-surface-sunken px-3 py-2 text-sm text-fg-muted">
						<Eye className="size-4 shrink-0" />
						{t("admin.readOnly")}
					</p>
				</div>
				<Outlet />
			</>
		);
	}
	return <Outlet />;
}

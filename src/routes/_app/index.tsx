import { createFileRoute } from "@tanstack/react-router";
import { Server } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";

export const Route = createFileRoute("/_app/")({
	component: ServersPage,
});

// Phase 3 replaces the empty state with the server list (TanStack Table).
function ServersPage() {
	const { t } = useTranslation();
	return (
		<Page>
			<PageHeader
				title={t("servers.title")}
				description={t("servers.description")}
			/>
			<EmptyState icon={<Server />} title={t("servers.emptyTitle")}>
				{t("servers.emptyBody")}
			</EmptyState>
		</Page>
	);
}

import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";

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
			<EmptyState icon={<ShieldCheck />} title={t("common.comingSoon")}>
				{t("placeholder.comingSoon")}
			</EmptyState>
		</Page>
	);
}

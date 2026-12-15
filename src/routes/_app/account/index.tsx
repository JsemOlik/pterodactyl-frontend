import { createFileRoute } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";

export const Route = createFileRoute("/_app/account/")({
	component: AccountPage,
});

function AccountPage() {
	const { t } = useTranslation();
	return (
		<Page>
			<PageHeader
				title={t("account.title")}
				description={t("account.description")}
			/>
			<EmptyState icon={<UserRound />} title={t("common.comingSoon")}>
				{t("placeholder.comingSoon")}
			</EmptyState>
		</Page>
	);
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	createDatabaseHostMutation,
	listDatabaseHostsQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import {
	blankDatabaseHost,
	DatabaseHostForm,
} from "#/components/admin/database-host-form";
import { Page, PageHeader } from "#/components/shell/page";
import { Card } from "#/components/ui/card";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/database-hosts/new")({
	component: NewDatabaseHostPage,
});

function NewDatabaseHostPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createDatabaseHostMutation());

	return (
		<Page className="max-w-4xl">
			<Link
				to="/admin/database-hosts"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.databaseHosts.back")}
			</Link>
			<PageHeader
				title={t("admin.databaseHosts.createTitle")}
				description={t("admin.databaseHosts.description")}
			/>
			<Card className="p-4">
				<DatabaseHostForm
					initial={blankDatabaseHost}
					submitLabel={t("admin.databaseHosts.create")}
					onSubmit={async (body) => {
						const host = await create.mutateAsync({ body });
						await queryClient.invalidateQueries({
							queryKey: listDatabaseHostsQueryKey(),
						});
						toast.success(t("admin.databaseHosts.created"));
						await navigate({
							to: "/admin/database-hosts/$hostId",
							params: { hostId: host.id },
						});
					}}
				/>
			</Card>
		</Page>
	);
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	createMountMutation,
	listMountsQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import { blankMount, MountForm } from "#/components/admin/mount-form";
import { Page, PageHeader } from "#/components/shell/page";
import { Card } from "#/components/ui/card";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/mounts/new")({
	component: NewMountPage,
});

function NewMountPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createMountMutation());

	return (
		<Page className="max-w-4xl">
			<Link
				to="/admin/mounts"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.mounts.back")}
			</Link>
			<PageHeader
				title={t("admin.mounts.createTitle")}
				description={t("admin.mounts.description")}
			/>
			<Card className="p-4">
				<MountForm
					initial={blankMount}
					submitLabel={t("admin.mounts.create")}
					onSubmit={async (body) => {
						const mount = await create.mutateAsync({ body });
						await queryClient.invalidateQueries({
							queryKey: listMountsQueryKey(),
						});
						toast.success(t("admin.mounts.created"));
						await navigate({
							to: "/admin/mounts/$mountId",
							params: { mountId: mount.id },
						});
					}}
				/>
			</Card>
		</Page>
	);
}

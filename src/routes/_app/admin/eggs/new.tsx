import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	createEggMutation,
	listEggsQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import { blankEgg, EggForm } from "#/components/admin/egg-form";
import { Page, PageHeader } from "#/components/shell/page";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/eggs/new")({
	component: NewEggPage,
});

function NewEggPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createEggMutation());

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<Link
				to="/admin/eggs"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.eggs.back")}
			</Link>
			<PageHeader
				title={t("admin.eggs.createTitle")}
				description={t("admin.eggs.createDescription")}
			/>
			<EggForm
				initial={blankEgg}
				submitLabel={t("admin.eggForm.create")}
				onSubmit={async (body) => {
					const egg = await create.mutateAsync({ body });
					await queryClient.invalidateQueries({ queryKey: listEggsQueryKey() });
					toast.success(t("admin.eggs.created"));
					await navigate({
						to: "/admin/eggs/$eggId/variables",
						params: { eggId: egg.id },
					});
				}}
			/>
		</Page>
	);
}

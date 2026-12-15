import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteEggMutation,
	getEggQueryKey,
	listEggsQueryKey,
	listTagsQueryKey,
	updateEggMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { SettingsSection } from "#/components/account/section";
import { EggForm, eggInput } from "#/components/admin/egg-form";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { useEgg } from "./route";

export const Route = createFileRoute("/_app/admin/eggs/$eggId/")({
	component: EggSettings,
});

function EggSettings() {
	const { t } = useTranslation();
	const egg = useEgg();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const update = useMutation(updateEggMutation());
	const [deleting, setDeleting] = useState(false);
	const remove = useMutation({
		...deleteEggMutation(),
		onSuccess: async () => {
			toast.success(t("admin.egg.deleted"));
			queryClient.removeQueries({
				queryKey: getEggQueryKey({ path: { egg: egg.id } }),
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: listEggsQueryKey() }),
				queryClient.invalidateQueries({ queryKey: listTagsQueryKey() }),
			]);
			await navigate({ to: "/admin/eggs" });
		},
	});

	return (
		<div className="flex flex-col gap-6">
			<EggForm
				initial={eggInput(egg)}
				submitLabel={t("admin.eggForm.save")}
				onSubmit={async (body) => {
					const saved = await update.mutateAsync({
						path: { egg: egg.id },
						body,
					});
					queryClient.setQueryData(
						getEggQueryKey({ path: { egg: egg.id } }),
						saved,
					);
					await Promise.all([
						queryClient.invalidateQueries({ queryKey: listEggsQueryKey() }),
						queryClient.invalidateQueries({ queryKey: listTagsQueryKey() }),
					]);
					toast.success(t("admin.egg.saved"));
				}}
			/>
			<SettingsSection
				title={t("admin.egg.deleteTitle")}
				description={t("admin.egg.deleteBody")}
			>
				<Button variant="danger" onClick={() => setDeleting(true)}>
					{t("common.delete")}
				</Button>
			</SettingsSection>
			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={t("admin.egg.deleteConfirmTitle", { name: egg.name })}
				description={t("admin.egg.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path: { egg: egg.id } })}
			/>
		</div>
	);
}

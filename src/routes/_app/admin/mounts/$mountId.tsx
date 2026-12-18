import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteMountMutation,
	getMountOptions,
	getMountQueryKey,
	listEggsOptions,
	listMountsQueryKey,
	listNodesOptions,
	setMountEggsMutation,
	setMountNodesMutation,
	updateMountMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MountedOn } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { LinkPicker } from "#/components/admin/link-picker";
import { MountForm, mountInput } from "#/components/admin/mount-form";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/admin/mounts/$mountId")({
	params: {
		parse: ({ mountId }) => ({ mountId: Number(mountId) }),
		stringify: ({ mountId }) => ({ mountId: String(mountId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getMountOptions({ path: { mount: params.mountId } }),
		);
	},
	component: MountPage,
});

const PICKER_SIZE = 100;

function useEggChoices(search: string | undefined) {
	return useQuery({
		...listEggsOptions({ query: { search, per_page: PICKER_SIZE } }),
		placeholderData: keepPreviousData,
	}).data;
}

function useNodeChoices(search: string | undefined) {
	return useQuery({
		...listNodesOptions({ query: { search, per_page: PICKER_SIZE } }),
		placeholderData: keepPreviousData,
	}).data;
}

function MountPage() {
	const { t } = useTranslation();
	const { mountId } = Route.useParams();
	const mountKey = getMountQueryKey({ path: { mount: mountId } });
	const { data: mount } = useSuspenseQuery(
		getMountOptions({ path: { mount: mountId } }),
	);
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [picking, setPicking] = useState<"eggs" | "nodes" | null>(null);
	const [deleting, setDeleting] = useState(false);
	const update = useMutation(updateMountMutation());
	const linkEggs = useMutation(setMountEggsMutation());
	const linkNodes = useMutation(setMountNodesMutation());
	const remove = useMutation({
		...deleteMountMutation(),
		onSuccess: async () => {
			toast.success(t("admin.mounts.deleted"));
			queryClient.removeQueries({ queryKey: mountKey });
			await queryClient.invalidateQueries({ queryKey: listMountsQueryKey() });
			await navigate({ to: "/admin/mounts" });
		},
	});
	const saved = async (next: typeof mount) => {
		queryClient.setQueryData(mountKey, next);
		await queryClient.invalidateQueries({ queryKey: listMountsQueryKey() });
	};

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<Link
				to="/admin/mounts"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.mounts.back")}
			</Link>
			<PageHeader
				title={mount.name}
				description={
					<span className="font-mono text-xs">
						{mount.source} → {mount.target}
					</span>
				}
			/>
			<div className="flex flex-col gap-6">
				<SettingsSection
					title={t("admin.mounts.settings")}
					description={t("admin.mounts.settingsBody")}
				>
					<MountForm
						key={mount.uuid}
						initial={mountInput(mount)}
						submitLabel={t("common.save")}
						onSubmit={async (body) => {
							await saved(
								await update.mutateAsync({ path: { mount: mount.id }, body }),
							);
							toast.success(t("admin.mounts.saved"));
						}}
					/>
				</SettingsSection>
				<SettingsSection
					title={t("admin.mounts.eggsTitle")}
					description={t("admin.mounts.eggsBody")}
				>
					<Links items={mount.eggs} onEdit={() => setPicking("eggs")} />
				</SettingsSection>
				<SettingsSection
					title={t("admin.mounts.nodesTitle")}
					description={t("admin.mounts.nodesBody")}
				>
					<Links items={mount.nodes} onEdit={() => setPicking("nodes")} />
				</SettingsSection>
				<SettingsSection
					title={t("admin.mounts.deleteTitle")}
					description={t("admin.mounts.deleteBody")}
				>
					<Button variant="danger" onClick={() => setDeleting(true)}>
						{t("common.delete")}
					</Button>
				</SettingsSection>
			</div>

			<DialogPresence value={picking === "eggs"}>
				{() => (
					<LinkPicker
						title={t("admin.mounts.eggsTitle")}
						description={t("admin.mounts.eggsBody")}
						current={mount.eggs}
						useList={useEggChoices}
						pending={linkEggs.isPending}
						onSave={async (ids) => {
							await saved(
								await linkEggs.mutateAsync({
									path: { mount: mount.id },
									body: { ids },
								}),
							);
							toast.success(t("admin.mounts.linksSaved"));
						}}
						onClose={() => setPicking(null)}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={picking === "nodes"}>
				{() => (
					<LinkPicker
						title={t("admin.mounts.nodesTitle")}
						description={t("admin.mounts.nodesBody")}
						current={mount.nodes}
						useList={useNodeChoices}
						pending={linkNodes.isPending}
						onSave={async (ids) => {
							await saved(
								await linkNodes.mutateAsync({
									path: { mount: mount.id },
									body: { ids },
								}),
							);
							toast.success(t("admin.mounts.linksSaved"));
						}}
						onClose={() => setPicking(null)}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={t("admin.mounts.deleteConfirmTitle", { name: mount.name })}
				description={t("admin.mounts.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path: { mount: mount.id } })}
			/>
		</Page>
	);
}

function Links({ items, onEdit }: { items: MountedOn[]; onEdit: () => void }) {
	const { t } = useTranslation();
	return (
		<div className="flex items-start justify-between gap-3">
			{items.length === 0 ? (
				<p className="text-sm text-fg-muted">{t("admin.mounts.none")}</p>
			) : (
				<div className="flex flex-wrap gap-1.5">
					{items.map((item) => (
						<Badge key={item.id} variant="outline">
							{item.name}
						</Badge>
					))}
				</div>
			)}
			<Button size="sm" onClick={onEdit}>
				{t("admin.mounts.edit")}
			</Button>
		</div>
	);
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, PackageOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	listMyServerAddonVersionsOptions,
	listMyServerInstalledAddonsQueryKey,
	removeMyServerAddonMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { InstalledAddon } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { EmptyState } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { type AddonTarget, providerNames, updateFor } from "#/lib/addons";
import { formatBytes } from "#/lib/units";
import { AddonIcon } from "./addon-icon";
import type { InstallableAddon } from "./install-dialog";

/** Every jar in the server's plugins or mods folder, with updates for the ones the panel installed. */
export function InstalledAddons({
	server,
	target,
	installed,
	error,
	canInstall,
	canRemove,
	onInstall,
}: {
	server: string;
	target: AddonTarget;
	installed: InstalledAddon[] | undefined;
	error: Error | null;
	canInstall: boolean;
	canRemove: boolean;
	onInstall: (addon: InstallableAddon) => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [removing, setRemoving] = useState<InstalledAddon>();
	const [confirming, setConfirming] = useState(false);
	const remove = useMutation(removeMyServerAddonMutation());

	if (error && !installed) {
		return <p className="text-sm text-danger">{error.message}</p>;
	}
	if (!installed) return <Skeleton className="h-40" />;
	if (installed.length === 0) {
		return (
			<EmptyState
				icon={<PackageOpen />}
				title={t(`server.addons.empty.${target.folder}`)}
			>
				{t("server.addons.emptyBody", { folder: target.folder })}
			</EmptyState>
		);
	}

	const name = removing?.source?.name ?? removing?.file ?? "";
	return (
		<>
			<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
				{installed.map((addon) => (
					<li key={addon.file} className="flex items-center gap-3.5 p-3.5">
						<AddonIcon url={addon.source?.icon_url} />
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-medium text-fg">
								{addon.source?.name ?? addon.file}
							</p>
							<p className="flex flex-wrap gap-x-3 text-xs text-fg-subtle">
								{addon.source ? (
									<>
										<span>{addon.source.version_name}</span>
										<span>{providerNames[addon.source.provider]}</span>
										<span className="truncate">{addon.file}</span>
									</>
								) : (
									<span>{t("server.addons.byHand")}</span>
								)}
								{addon.size ? <span>{formatBytes(addon.size)}</span> : null}
							</p>
						</div>
						{addon.source && canInstall ? (
							<UpdateButton
								server={server}
								target={target}
								source={addon.source}
								onInstall={onInstall}
							/>
						) : null}
						{canRemove ? (
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("server.addons.removeName", {
									name: addon.source?.name ?? addon.file,
								})}
								onClick={() => {
									setRemoving(addon);
									setConfirming(true);
								}}
							>
								<Trash2 />
							</Button>
						) : null}
					</li>
				))}
			</ul>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title={t("server.addons.removeTitle", { name })}
				description={t("server.addons.removeBody", {
					file: removing?.file ?? "",
				})}
				confirmLabel={t("server.addons.remove")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (!removing) return;
					await remove.mutateAsync({
						path: { server, folder: target.folder, file: removing.file },
					});
					await queryClient.invalidateQueries({
						queryKey: listMyServerInstalledAddonsQueryKey({
							path: { server },
							query: { folder: target.folder },
						}),
					});
					toast.success(t("server.addons.removed", { name }));
				}}
			/>
		</>
	);
}

/** Appears once the add-on's site has something newer for this server. */
function UpdateButton({
	server,
	target,
	source,
	onInstall,
}: {
	server: string;
	target: AddonTarget;
	source: NonNullable<InstalledAddon["source"]>;
	onInstall: (addon: InstallableAddon) => void;
}) {
	const { t } = useTranslation();
	const { data } = useQuery({
		...listMyServerAddonVersionsOptions({
			path: { server, provider: source.provider, project: source.project_id },
			query: { loader: target.loader, game_version: target.gameVersion },
		}),
		enabled: target.providers.includes(source.provider),
		staleTime: 5 * 60_000,
		retry: false,
	});
	const update = data ? updateFor(data, source.version_id) : undefined;
	if (!update) return null;
	return (
		<Button
			size="sm"
			title={t("server.addons.updateTo", { version: update.name })}
			onClick={() => onInstall(source)}
		>
			<ArrowUp />
			{t("server.addons.update")}
		</Button>
	);
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerModpackQueryKey,
	getMyServerQueryKey,
	removeMyServerModpackMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { InstalledModpack } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { AddonIcon } from "#/components/server/addons/addon-icon";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { toast } from "#/components/ui/toaster";
import { loaderNames } from "#/lib/addons";
import { modpackSites } from "#/lib/modpacks";

/** The modpack the server runs, whether it installed, and mods to add by hand. */
export function CurrentModpack({
	server,
	modpack,
	canInstall,
	canRemove,
	onInstall,
}: {
	server: string;
	modpack: InstalledModpack;
	canInstall: boolean;
	canRemove: boolean;
	onInstall: (modpack: InstalledModpack) => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [removing, setRemoving] = useState(false);
	const path = { server };
	const remove = useMutation({
		...removeMyServerModpackMutation(),
		onSuccess: async () => {
			toast.success(t("server.modpacks.removed", { name: modpack.name }));
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: getMyServerModpackQueryKey({ path }),
				}),
				queryClient.invalidateQueries({
					queryKey: getMyServerQueryKey({ path }),
				}),
			]);
		},
	});

	return (
		<Card className="flex flex-col gap-3 p-4">
			<div className="flex flex-wrap items-center gap-3.5">
				<AddonIcon url={modpack.icon_url} />
				<div className="min-w-0 flex-1">
					<p className="flex items-center gap-2">
						<a
							href={modpack.page_url}
							target="_blank"
							rel="noreferrer"
							className="truncate text-sm font-medium text-fg hover:underline"
						>
							{modpack.name}
						</a>
						<Badge variant={modpack.complete ? "success" : "danger"}>
							{modpack.complete
								? t("server.addons.installedBadge")
								: t("server.modpacks.failed")}
						</Badge>
					</p>
					<p className="flex flex-wrap gap-x-3 text-xs text-fg-subtle">
						<span>{modpack.version_name}</span>
						<span>
							{t("server.modpacks.game", { version: modpack.game_version })}
						</span>
						<span>
							{loaderNames[modpack.loader]} {modpack.loader_version}
						</span>
						<span>{modpackSites[modpack.provider]}</span>
					</p>
				</div>
				<div className="flex gap-2">
					{canInstall ? (
						<Button size="sm" onClick={() => onInstall(modpack)}>
							{modpack.complete
								? t("server.addons.change")
								: t("server.addons.tryAgain")}
						</Button>
					) : null}
					{canRemove ? (
						<Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>
							{t("server.addons.remove")}
						</Button>
					) : null}
				</div>
			</div>

			{modpack.complete ? null : (
				<p className="text-sm text-fg-muted">
					{t("server.modpacks.failedBody")}{" "}
					<Link
						to="/server/$server/files/edit"
						params={{ server }}
						search={{ file: `/${modpack.log}` }}
						className="font-medium text-link hover:underline"
					>
						{t("server.modpacks.openLog")}
					</Link>
				</p>
			)}
			{modpack.missing.length > 0 ? (
				<div className="text-sm">
					<p className="text-warning-soft-fg">
						{t("server.modpacks.missing", { count: modpack.missing.length })}
					</p>
					<ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
						{modpack.missing.map((mod) => (
							<li key={mod.page_url}>
								<a
									href={mod.page_url}
									target="_blank"
									rel="noreferrer"
									className="text-link hover:underline"
								>
									{mod.name}
								</a>
							</li>
						))}
					</ul>
				</div>
			) : null}

			<ConfirmDialog
				open={removing}
				onOpenChange={setRemoving}
				title={t("server.addons.removeTitle", { name: modpack.name })}
				description={t("server.modpacks.removeBody")}
				confirmLabel={t("server.addons.remove")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path })}
			/>
		</Card>
	);
}

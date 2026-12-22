import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerModpackQueryKey,
	installMyServerModpackMutation,
	listMyServerModpackVersionsOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	InstalledModpack,
	Modpack,
	MyServer,
} from "#/api/generated/types.gen";
import { AddonIcon } from "#/components/server/addons/addon-icon";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { formatDate } from "#/lib/format";
import { memoryShortfall, modpackSites } from "#/lib/modpacks";
import { formatBytes } from "#/lib/units";

/** What the dialog needs to know; both a search result and the installed one have it. */
export type InstallableModpack = Pick<
	Modpack,
	"provider" | "project_id" | "name" | "icon_url" | "page_url"
>;

const MIB = 1024 * 1024;

/** Picks a version, says what happens to the server, and starts the install. */
export function InstallModpackDialog({
	server,
	modpack,
	current,
	version: initial,
	onInstalled,
	onClose,
}: {
	server: MyServer;
	modpack: InstallableModpack;
	current:
		| Pick<InstalledModpack, "provider" | "project_id" | "version_name">
		| null
		| undefined;
	/** Picked to begin with, in place of the newest release. */
	version?: string;
	/** The install has started, and this is the server now. */
	onInstalled: (server: MyServer) => void;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [picked, setPicked] = useState(initial);
	const [deleteFiles, setDeleteFiles] = useState(false);
	const path = { server: server.uuid };
	const { data: versions, error } = useQuery({
		...listMyServerModpackVersionsOptions({
			path: {
				...path,
				provider: modpack.provider,
				project: modpack.project_id,
			},
		}),
		staleTime: 5 * 60_000,
	});
	const install = useMutation({
		...installMyServerModpackMutation(),
		onSuccess: (saved) => {
			queryClient.removeQueries({
				queryKey: getMyServerModpackQueryKey({ path }),
			});
			toast.success(t("server.modpacks.started", { name: modpack.name }));
			onClose();
			onInstalled(saved);
		},
	});

	const version =
		versions?.find((entry) => entry.id === picked) ??
		versions?.find((entry) => entry.channel === "release") ??
		versions?.[0];
	const updating =
		current?.provider === modpack.provider &&
		current.project_id === modpack.project_id;
	const needed = version
		? memoryShortfall(server.limits.memory, version.memory)
		: undefined;

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open && !install.isPending) onClose();
			}}
		>
			<DialogContent>
				<DialogHeader>
					<div className="flex items-center gap-3">
						<AddonIcon url={modpack.icon_url} />
						<div className="min-w-0">
							<DialogTitle className="truncate">{modpack.name}</DialogTitle>
							<DialogDescription>
								{updating
									? t("server.addons.currentVersion", {
											version: current.version_name,
										})
									: t("server.addons.from", {
											site: modpackSites[modpack.provider],
										})}
							</DialogDescription>
						</div>
					</div>
				</DialogHeader>
				<DialogBody className="flex flex-col gap-4 pt-1">
					{error ? (
						<p className="text-sm text-danger">{error.message}</p>
					) : !versions ? (
						<Skeleton className="h-14" />
					) : !version ? (
						<p className="text-sm text-fg-muted">
							{t("server.modpacks.noVersion")}
						</p>
					) : (
						<>
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="modpack_version">
									{t("server.addons.version")}
								</Label>
								<Select
									items={versions.map((entry) => ({
										value: entry.id,
										label: entry.name,
									}))}
									value={version.id}
									disabled={install.isPending}
									onValueChange={(value) => setPicked(value as string)}
								>
									<SelectTrigger id="modpack_version" />
									<SelectContent className="max-h-72">
										{versions.map((entry) => (
											<SelectItem key={entry.id} value={entry.id}>
												{entry.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-subtle">
									{version.channel === "release" ? null : (
										<Badge variant="warning">
											{t(`server.addons.channels.${version.channel}`)}
										</Badge>
									)}
									{version.published_at ? (
										<span>{formatDate(version.published_at)}</span>
									) : null}
									{version.game_versions.length > 0 ? (
										<span>
											{t("server.modpacks.game", {
												version: version.game_versions.join(", "),
											})}
										</span>
									) : null}
								</p>
							</div>
							{needed ? (
								<p className="text-sm text-warning-soft-fg">
									{t(
										version.memory
											? "server.modpacks.memory"
											: "server.modpacks.memoryUsual",
										{
											needed: formatBytes(needed * MIB),
											limit: formatBytes(server.limits.memory * MIB),
										},
									)}
								</p>
							) : null}
							<p className="text-sm text-fg-muted">
								{t(
									updating
										? "server.modpacks.whatUpdates"
										: "server.modpacks.whatHappens",
								)}
							</p>
							<div className="flex items-start gap-2.5 text-sm">
								<Checkbox
									id="modpack_delete"
									className="mt-0.5"
									checked={deleteFiles}
									disabled={install.isPending}
									onCheckedChange={(checked) =>
										setDeleteFiles(checked === true)
									}
								/>
								<label htmlFor="modpack_delete">
									<span className="text-fg">
										{t("server.modpacks.deleteFiles")}
									</span>
									<span className="block text-fg-muted">
										{t("server.modpacks.deleteFilesHint")}
									</span>
								</label>
							</div>
						</>
					)}
				</DialogBody>
				<DialogFooter>
					<a
						href={modpack.page_url}
						target="_blank"
						rel="noreferrer"
						className={buttonVariants({
							variant: "ghost",
							className: "sm:mr-auto",
						})}
					>
						<ExternalLink />
						{t("server.addons.openPage", {
							site: modpackSites[modpack.provider],
						})}
					</a>
					<Button
						variant={deleteFiles ? "danger" : "primary"}
						disabled={!version || install.isPending}
						onClick={() =>
							version &&
							install.mutate({
								path,
								body: {
									provider: modpack.provider,
									project_id: modpack.project_id,
									version_id: version.id,
									delete_files: deleteFiles,
								},
							})
						}
					>
						{install.isPending
							? t("server.modpacks.preparing")
							: deleteFiles
								? t("server.modpacks.deleteAndInstall")
								: t("server.addons.install")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

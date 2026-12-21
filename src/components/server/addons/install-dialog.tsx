import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	installMyServerAddonMutation,
	listMyServerAddonVersionsOptions,
	listMyServerInstalledAddonsQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { Addon, InstalledAddon } from "#/api/generated/types.gen";
import { useServerSocket } from "#/components/server/socket";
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
import {
	type AddonTarget,
	findInstalled,
	missingRequirements,
	providerNames,
	recommended,
} from "#/lib/addons";
import { formatDate } from "#/lib/format";
import { formatBytes } from "#/lib/units";
import { AddonIcon } from "./addon-icon";

/** What the dialog needs to know about an add-on; both a search result and an installed one have it. */
export type InstallableAddon = Pick<
	Addon,
	"provider" | "project_id" | "name" | "icon_url" | "page_url"
>;

/** Picks a version, shows what else it needs, and installs it all. */
export function InstallDialog({
	server,
	addon,
	target,
	installed,
	onClose,
}: {
	server: string;
	addon: InstallableAddon;
	target: AddonTarget;
	installed: InstalledAddon[] | undefined;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { state } = useServerSocket();
	const [picked, setPicked] = useState<string>();
	const [withRequirements, setWithRequirements] = useState(true);
	const install = useMutation(installMyServerAddonMutation());
	const [installing, setInstalling] = useState<string>();

	const { provider } = addon;
	const query = { loader: target.loader, game_version: target.gameVersion };
	const versionsOf = (project: string) =>
		listMyServerAddonVersionsOptions({
			path: { server, provider, project },
			query,
		});
	const { data: versions, error } = useQuery({
		...versionsOf(addon.project_id),
		staleTime: 5 * 60_000,
	});
	const version =
		versions?.find((entry) => entry.id === picked) ??
		(versions ? (recommended(versions) ?? versions[0]) : undefined);
	const current = findInstalled(installed, addon);

	const { data: requirements } = useQuery({
		queryKey: [
			"addon-requirements",
			server,
			provider,
			version?.id,
			query,
			installed?.map((entry) => entry.source?.project_id),
		],
		enabled: version !== undefined && installed !== undefined,
		queryFn: () =>
			missingRequirements(
				version?.dependencies ?? [],
				(project_id) =>
					project_id === addon.project_id ||
					findInstalled(installed, { provider, project_id }) !== undefined,
				(project) =>
					queryClient.fetchQuery({
						...versionsOf(project),
						staleTime: 5 * 60_000,
					}),
			),
	});
	const available = requirements?.filter((entry) => entry.version) ?? [];
	const unavailable = requirements?.filter((entry) => !entry.version) ?? [];
	const items = versions?.map((entry) => ({
		value: entry.id,
		label: entry.name,
	}));

	const submit = async () => {
		if (!version) return;
		const steps = [
			...(withRequirements ? available : []).map((entry) => ({
				project_id: entry.projectId ?? "",
				version_id: entry.version?.id,
				name: entry.name,
			})),
			{
				project_id: addon.project_id,
				version_id: version.id,
				name: addon.name,
			},
		];
		try {
			for (const { name, ...step } of steps) {
				setInstalling(name);
				await install.mutateAsync({
					path: { server },
					body: { provider, ...query, ...step },
				});
			}
		} catch {
			// Failed requests already show why; what was installed before it stays.
			return;
		} finally {
			setInstalling(undefined);
			await queryClient.invalidateQueries({
				queryKey: listMyServerInstalledAddonsQueryKey({
					path: { server },
					query: { folder: target.folder },
				}),
			});
		}
		toast.success(
			t(
				state === "running" || state === "starting"
					? "server.addons.installedRestart"
					: "server.addons.installedDone",
				{ name: addon.name },
			),
		);
		onClose();
	};

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open && !installing) onClose();
			}}
		>
			<DialogContent>
				<DialogHeader>
					<div className="flex items-center gap-3">
						<AddonIcon url={addon.icon_url} />
						<div className="min-w-0">
							<DialogTitle className="truncate">{addon.name}</DialogTitle>
							<DialogDescription>
								{current?.source
									? t("server.addons.currentVersion", {
											version: current.source.version_name,
										})
									: t("server.addons.from", { site: providerNames[provider] })}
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
							{target.gameVersion
								? t("server.addons.noVersionFor", {
										version: target.gameVersion,
									})
								: t("server.addons.noVersion")}
						</p>
					) : (
						<>
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="addon_version">
									{t("server.addons.version")}
								</Label>
								<Select
									items={items}
									value={version.id}
									disabled={installing !== undefined}
									onValueChange={(value) => setPicked(value as string)}
								>
									<SelectTrigger id="addon_version" />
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
									{version.file?.size ? (
										<span>{formatBytes(version.file.size)}</span>
									) : null}
									{version.game_versions.length > 0 ? (
										<span>
											{t("server.addons.madeFor", {
												versions: summarize(version.game_versions),
											})}
										</span>
									) : null}
								</p>
							</div>
							{version.file ? null : (
								<p className="text-sm text-warning-soft-fg">
									{t("server.addons.notDownloadable")}
								</p>
							)}
							{version.dependencies.length > 0 && !requirements ? (
								<Skeleton className="h-6" />
							) : null}
							{available.length > 0 ? (
								<div className="flex items-start gap-2.5 text-sm">
									<Checkbox
										id="addon_requirements"
										className="mt-0.5"
										checked={withRequirements}
										disabled={installing !== undefined}
										onCheckedChange={(checked) =>
											setWithRequirements(checked === true)
										}
									/>
									<label htmlFor="addon_requirements">
										<span className="text-fg">
											{t("server.addons.alsoInstall")}
										</span>
										<span className="block text-fg-muted">
											{available.map((entry) => entry.name).join(", ")}
										</span>
									</label>
								</div>
							) : null}
							{unavailable.length > 0 ? (
								<p className="text-sm text-warning-soft-fg">
									{t("server.addons.getYourself", {
										names: unavailable.map((entry) => entry.name).join(", "),
									})}
								</p>
							) : null}
						</>
					)}
				</DialogBody>
				<DialogFooter>
					<a
						href={addon.page_url}
						target="_blank"
						rel="noreferrer"
						className={buttonVariants({
							variant: "ghost",
							className: "sm:mr-auto",
						})}
					>
						<ExternalLink />
						{t("server.addons.openPage", { site: providerNames[provider] })}
					</a>
					<Button
						variant="primary"
						disabled={
							!version?.file ||
							version.id === current?.source?.version_id ||
							installing !== undefined ||
							(version.dependencies.length > 0 && !requirements)
						}
						onClick={submit}
					>
						{installing
							? t("server.addons.installing", { name: installing })
							: version && version.id === current?.source?.version_id
								? t("server.addons.installedBadge")
								: current
									? t("server.addons.change")
									: t("server.addons.install")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** The first few versions; popular plugins list dozens. */
function summarize(versions: string[]): string {
	return versions.length > 4
		? `${versions.slice(0, 3).join(", ")} +${versions.length - 3}`
		: versions.join(", ");
}

import { useInfiniteQuery } from "@tanstack/react-query";
import { Check, Download, ExternalLink, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { searchMyServerAddonsInfiniteOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	Addon,
	AddonProvider,
	InstalledAddon,
} from "#/api/generated/types.gen";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import {
	type AddonTarget,
	findInstalled,
	formatCount,
	providerNames,
} from "#/lib/addons";
import { formatRelative } from "#/lib/format";
import { AddonIcon } from "./addon-icon";

/** One site's search results, or its most popular add-ons. */
export function BrowseAddons({
	server,
	target,
	provider,
	search,
	installed,
	canInstall,
	onInstall,
}: {
	server: string;
	target: AddonTarget;
	provider: AddonProvider;
	search: string | undefined;
	installed: InstalledAddon[] | undefined;
	canInstall: boolean;
	onInstall: (addon: Addon) => void;
}) {
	const { t } = useTranslation();
	const results = useInfiniteQuery({
		...searchMyServerAddonsInfiniteOptions({
			path: { server },
			query: {
				provider,
				loader: target.loader,
				game_version: target.gameVersion,
				query: search,
			},
		}),
		initialPageParam: 1,
		getNextPageParam: (last) => (last.has_more ? last.page + 1 : undefined),
		staleTime: 5 * 60_000,
		retry: false,
	});

	if (results.error && !results.data) {
		return (
			<EmptyState
				icon={<SearchX />}
				title={t("server.addons.failed", { site: providerNames[provider] })}
				action={
					<Button onClick={() => results.refetch()}>
						{t("server.addons.tryAgain")}
					</Button>
				}
			>
				{results.error.message}
			</EmptyState>
		);
	}
	if (!results.data) {
		return (
			<div className="flex flex-col gap-2">
				{["a", "b", "c", "d", "e", "f"].map((key) => (
					<Skeleton key={key} className="h-[4.75rem]" />
				))}
			</div>
		);
	}

	// A page can shift between requests, which would show something twice.
	const addons = [
		...new Map(
			results.data.pages
				.flatMap((page) => page.data)
				.map((addon) => [addon.project_id, addon]),
		).values(),
	];
	if (addons.length === 0) {
		return (
			<EmptyState icon={<SearchX />} title={t("server.addons.nothingTitle")}>
				{t("server.addons.nothingBody")}
			</EmptyState>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
				{addons.map((addon) => (
					<li
						key={addon.project_id}
						className="flex items-center gap-3.5 p-3.5"
					>
						<AddonIcon url={addon.icon_url} />
						<div className="min-w-0 flex-1">
							<p className="flex items-baseline gap-2">
								<span className="truncate text-sm font-medium text-fg">
									{addon.name}
								</span>
								{addon.author ? (
									<span className="truncate text-xs text-fg-subtle">
										{t("server.addons.by", { author: addon.author })}
									</span>
								) : null}
							</p>
							<p className="line-clamp-2 text-sm text-fg-muted sm:line-clamp-1">
								{addon.summary}
							</p>
							<p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-fg-subtle">
								<span>
									{t("server.addons.downloads", {
										count: addon.downloads,
										formatted: formatCount(addon.downloads),
									})}
								</span>
								{addon.updated_at ? (
									<span>
										{t("server.addons.updated", {
											when: formatRelative(addon.updated_at),
										})}
									</span>
								) : null}
							</p>
						</div>
						{findInstalled(installed, addon) ? (
							<Badge variant="success">
								<Check />
								{t("server.addons.installedBadge")}
							</Badge>
						) : null}
						{addon.installable && canInstall ? (
							<Button
								size="sm"
								aria-label={t("server.addons.installName", {
									name: addon.name,
								})}
								onClick={() => onInstall(addon)}
							>
								<Download />
								<span className="hidden sm:inline">
									{findInstalled(installed, addon)
										? t("server.addons.versions")
										: t("server.addons.install")}
								</span>
							</Button>
						) : (
							<a
								href={addon.page_url}
								target="_blank"
								rel="noreferrer"
								title={
									addon.installable
										? undefined
										: t("server.addons.notDownloadable")
								}
								className={buttonVariants({ variant: "ghost", size: "sm" })}
							>
								<ExternalLink />
								{t("server.addons.view")}
							</a>
						)}
					</li>
				))}
			</ul>
			{results.hasNextPage ? (
				<Button
					className="self-center"
					disabled={results.isFetchingNextPage}
					onClick={() => results.fetchNextPage()}
				>
					{results.isFetchingNextPage
						? t("server.addons.loading")
						: t("server.addons.more")}
				</Button>
			) : null}
		</div>
	);
}

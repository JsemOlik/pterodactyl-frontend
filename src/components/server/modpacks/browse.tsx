import { useInfiniteQuery } from "@tanstack/react-query";
import { Download, ExternalLink, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { searchMyServerModpacksInfiniteOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { Modpack, ModpackProvider } from "#/api/generated/types.gen";
import { ProjectRow } from "#/components/server/addons/project-row";
import { EmptyState } from "#/components/shell/page";
import { Button, buttonVariants } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { modpackSites } from "#/lib/modpacks";

/** One site's search results, or its most popular modpacks. */
export function BrowseModpacks({
	server,
	provider,
	search,
	canInstall,
	onInstall,
}: {
	server: string;
	provider: ModpackProvider;
	search: string | undefined;
	canInstall: boolean;
	onInstall: (modpack: Modpack) => void;
}) {
	const { t } = useTranslation();
	const results = useInfiniteQuery({
		...searchMyServerModpacksInfiniteOptions({
			path: { server },
			query: { provider, query: search },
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
				title={t("server.addons.failed", { site: modpackSites[provider] })}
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
	const modpacks = [
		...new Map(
			results.data.pages
				.flatMap((page) => page.data)
				.map((modpack) => [modpack.project_id, modpack]),
		).values(),
	];
	if (modpacks.length === 0) {
		return (
			<EmptyState icon={<SearchX />} title={t("server.addons.nothingTitle")}>
				{t("server.modpacks.nothingBody")}
			</EmptyState>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
				{modpacks.map((modpack) => (
					<ProjectRow key={modpack.project_id} project={modpack}>
						{canInstall ? (
							<Button
								size="sm"
								aria-label={t("server.addons.installName", {
									name: modpack.name,
								})}
								onClick={() => onInstall(modpack)}
							>
								<Download />
								<span className="hidden sm:inline">
									{t("server.addons.install")}
								</span>
							</Button>
						) : (
							<a
								href={modpack.page_url}
								target="_blank"
								rel="noreferrer"
								className={buttonVariants({ variant: "ghost", size: "sm" })}
							>
								<ExternalLink />
								{t("server.addons.view")}
							</a>
						)}
					</ProjectRow>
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

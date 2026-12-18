import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ChevronLeft, Download, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	getEggOptions,
	getEggQueryKey,
	listEggsQueryKey,
	listTagsQueryKey,
	updateEggFromImportMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import {
	downloadEgg,
	pickEggFile,
	reportImportError,
} from "#/components/admin/egg-file";
import { TagBadge } from "#/components/admin/tag-badge";
import { Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { Tooltip } from "#/components/ui/tooltip";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_app/admin/eggs/$eggId")({
	params: {
		parse: ({ eggId }) => ({ eggId: Number(eggId) }),
		stringify: ({ eggId }) => ({ eggId: String(eggId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getEggOptions({ path: { egg: params.eggId } }),
		);
	},
	component: EggLayout,
});

/** The egg, loaded by the layout for every tab. */
export function useEgg() {
	const { eggId } = Route.useParams();
	return useSuspenseQuery(getEggOptions({ path: { egg: eggId } })).data;
}

const tabs = [
	{ to: "/admin/eggs/$eggId", label: "settings", exact: true },
	{ to: "/admin/eggs/$eggId/variables", label: "variables" },
	{ to: "/admin/eggs/$eggId/script", label: "script" },
] as const;

function EggLayout() {
	const { t } = useTranslation();
	const egg = useEgg();
	const queryClient = useQueryClient();
	const [exporting, setExporting] = useState(false);
	const reimport = useMutation(updateEggFromImportMutation());
	// Forms keep their own copy of the egg; remounting them shows a re-imported file.
	const [version, setVersion] = useState(0);

	const updateFromFile = async () => {
		const file = await pickEggFile(t);
		if (!file) return;
		try {
			const updated = await reimport.mutateAsync({
				path: { egg: egg.id },
				body: file,
			});
			queryClient.setQueryData(
				getEggQueryKey({ path: { egg: egg.id } }),
				updated,
			);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: listEggsQueryKey() }),
				queryClient.invalidateQueries({ queryKey: listTagsQueryKey() }),
			]);
			setVersion((current) => current + 1);
			toast.success(t("admin.egg.updatedFromFile"));
		} catch (error) {
			if (!reportImportError(error, t)) throw error;
		}
	};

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
				title={egg.name}
				description={
					<span className="flex flex-wrap items-center gap-1.5">
						{egg.author}
						{egg.tags.map((tag) => (
							<TagBadge key={tag.id} tag={tag} />
						))}
					</span>
				}
				actions={
					<>
						<Tooltip content={t("admin.egg.updateFromFileHint")}>
							<Button
								disabled={reimport.isPending}
								onClick={() => void updateFromFile()}
							>
								<Upload />
								{t("admin.egg.updateFromFile")}
							</Button>
						</Tooltip>
						<Button
							disabled={exporting}
							onClick={async () => {
								setExporting(true);
								try {
									await downloadEgg(egg);
								} catch (error) {
									toast.error((error as Error).message);
								} finally {
									setExporting(false);
								}
							}}
						>
							<Download />
							{t("admin.egg.export")}
						</Button>
					</>
				}
			/>
			<nav className="flex items-center gap-1 overflow-x-auto border-b border-border">
				{tabs.map((tab) => (
					<Link
						key={tab.to}
						to={tab.to}
						params={{ eggId: egg.id }}
						activeOptions={{ exact: "exact" in tab }}
						className={cn(
							"-mb-px inline-flex h-9 items-center border-b-2 border-transparent px-2 text-sm whitespace-nowrap text-fg-muted outline-none hover:text-fg",
							"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring",
							"data-[status=active]:border-fg data-[status=active]:text-fg",
						)}
					>
						{t(`admin.eggs.tabs.${tab.label}`)}
					</Link>
				))}
			</nav>
			<Outlet key={version} />
		</Page>
	);
}

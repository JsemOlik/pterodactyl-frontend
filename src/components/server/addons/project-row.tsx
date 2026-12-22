import type * as React from "react";
import { useTranslation } from "react-i18next";
import type { Addon } from "#/api/generated/types.gen";
import { formatCount } from "#/lib/addons";
import { formatRelative } from "#/lib/format";
import { AddonIcon } from "./addon-icon";

/** A search result from one of the sites, with its buttons as children. */
export function ProjectRow({
	project,
	children,
}: {
	project: Pick<
		Addon,
		"name" | "author" | "summary" | "icon_url" | "downloads" | "updated_at"
	>;
	children: React.ReactNode;
}) {
	const { t } = useTranslation();
	return (
		<li className="flex items-center gap-3.5 p-3.5">
			<AddonIcon url={project.icon_url} />
			<div className="min-w-0 flex-1">
				<p className="flex items-baseline gap-2">
					<span className="truncate text-sm font-medium text-fg">
						{project.name}
					</span>
					{project.author ? (
						<span className="truncate text-xs text-fg-subtle">
							{t("server.addons.by", { author: project.author })}
						</span>
					) : null}
				</p>
				<p className="line-clamp-2 text-sm text-fg-muted sm:line-clamp-1">
					{project.summary}
				</p>
				<p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-fg-subtle">
					<span>
						{t("server.addons.downloads", {
							count: project.downloads,
							formatted: formatCount(project.downloads),
						})}
					</span>
					{project.updated_at ? (
						<span>
							{t("server.addons.updated", {
								when: formatRelative(project.updated_at),
							})}
						</span>
					) : null}
				</p>
			</div>
			{children}
		</li>
	);
}

import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listMyUpdatesOptions } from "#/api/generated/@tanstack/react-query.gen";
import { usePanelName } from "#/api/use-panel-name";
import { Badge } from "#/components/ui/badge";
import { Sheet, SheetContent, SheetTitle } from "#/components/ui/sheet";
import { Tooltip } from "#/components/ui/tooltip";
import { countUpdates } from "#/lib/updates";
import { cn } from "#/lib/utils";
import { LogoMark } from "./logo";
import { useNavSections } from "./nav";
import { modKey, useShell } from "./shell-state";

function Brand({ collapsed }: { collapsed: boolean }) {
	const panelName = usePanelName();
	return (
		<Link
			to="/"
			className={cn(
				"flex h-8 min-w-0 items-center gap-2 rounded-md px-1.5 font-semibold tracking-tight text-fg hover:bg-hover",
				collapsed && "justify-center px-0",
			)}
		>
			<LogoMark />
			<span className={cn("truncate text-sm", collapsed && "sr-only")}>
				{panelName}
			</span>
		</Link>
	);
}

/** How many updates the last check found. */
function UpdateCount() {
	const { data } = useQuery({
		...listMyUpdatesOptions(),
		staleTime: 5 * 60_000,
		retry: false,
	});
	const count = countUpdates(data ?? []);
	return count > 0 ? (
		<Badge variant="accent" className="ml-auto tabular-nums">
			{count}
		</Badge>
	) : null;
}

export function SidebarNav({
	collapsed = false,
	onNavigate,
}: {
	collapsed?: boolean;
	onNavigate?: () => void;
}) {
	const { t } = useTranslation();
	const sections = useNavSections();
	return (
		<nav aria-label={t("nav.mainNavigation")} className="flex flex-col gap-4">
			{sections.map((section) => (
				<div key={section.id} className="flex flex-col gap-px">
					{collapsed ? (
						<div
							aria-hidden
							className="mx-2 mb-1 h-px bg-border first:hidden"
						/>
					) : (
						<h2 className="px-2 pb-1 text-xs font-medium text-fg-subtle">
							{section.label(t)}
						</h2>
					)}
					<ul className="flex flex-col gap-px">
						{section.items.map((item) => {
							const label = item.label(t);
							const link = (
								<Link
									to={item.to}
									activeOptions={{ exact: item.exact }}
									onClick={onNavigate}
									aria-label={collapsed ? label : undefined}
									className={cn(
										"group/nav flex h-7 items-center gap-2 rounded-md px-2 text-sm text-fg-muted",
										"transition-colors duration-75 hover:bg-hover hover:text-fg",
										"data-[status=active]:bg-active data-[status=active]:font-medium data-[status=active]:text-fg",
										collapsed && "size-8 justify-center px-0",
									)}
								>
									<item.icon
										className="size-4 shrink-0 text-fg-subtle group-hover/nav:text-fg-muted group-data-[status=active]/nav:text-fg"
										aria-hidden
									/>
									{collapsed ? null : (
										<>
											<span className="truncate">{label}</span>
											{item.id === "servers.updates" ? <UpdateCount /> : null}
										</>
									)}
								</Link>
							);
							return (
								<li key={item.id}>
									{collapsed ? (
										<Tooltip content={label} side="right">
											{link}
										</Tooltip>
									) : (
										link
									)}
								</li>
							);
						})}
					</ul>
				</div>
			))}
		</nav>
	);
}

/** Desktop sidebar: full width or an icon rail, persisted. Hidden below md. */
export function AppSidebar() {
	const { t } = useTranslation();
	const { sidebarCollapsed: collapsed, toggleSidebar } = useShell();
	const toggleLabel = collapsed ? t("nav.expand") : t("nav.collapse");

	return (
		<aside
			data-collapsed={collapsed || undefined}
			className={cn(
				"sticky top-(--banner) hidden h-[calc(100dvh-var(--banner))] shrink-0 flex-col border-r border-border bg-surface-sunken md:flex",
				"transition-[width] duration-200 ease-(--ease-snappy)",
				collapsed ? "w-13" : "w-58",
			)}
		>
			<div
				className={cn(
					"flex h-12 shrink-0 items-center px-2.5",
					collapsed && "justify-center",
				)}
			>
				<Brand collapsed={collapsed} />
			</div>
			<div
				className={cn(
					"min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2.5 pt-2 pb-4",
					collapsed && "flex flex-col items-center",
				)}
			>
				<SidebarNav collapsed={collapsed} />
			</div>
			<div
				className={cn(
					"flex shrink-0 items-center border-t border-border p-2.5",
					collapsed && "justify-center",
				)}
			>
				<Tooltip
					content={toggleLabel}
					shortcut={`${modKey}B`}
					side={collapsed ? "right" : "top"}
				>
					<button
						type="button"
						onClick={toggleSidebar}
						aria-label={toggleLabel}
						aria-expanded={!collapsed}
						className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-hover hover:text-fg"
					>
						{collapsed ? (
							<PanelLeftOpen className="size-4" />
						) : (
							<PanelLeftClose className="size-4" />
						)}
					</button>
				</Tooltip>
			</div>
		</aside>
	);
}

/** Below md the sidebar lives in a sheet opened from the top bar. */
export function MobileNav() {
	const { t } = useTranslation();
	const { mobileNavOpen, setMobileNavOpen } = useShell();
	return (
		<Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
			<SheetContent side="left" className="bg-surface-sunken">
				<SheetTitle className="sr-only">{t("nav.mainNavigation")}</SheetTitle>
				<div className="flex h-12 shrink-0 items-center px-2.5">
					<Brand collapsed={false} />
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto px-2.5 pt-2 pb-4">
					<SidebarNav onNavigate={() => setMobileNavOpen(false)} />
				</div>
			</SheetContent>
		</Sheet>
	);
}

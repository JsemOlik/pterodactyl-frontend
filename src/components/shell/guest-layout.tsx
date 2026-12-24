import type * as React from "react";
import { usePanelName } from "#/api/use-panel-name";
import { LogoMark } from "./logo";
import { ThemeMenu } from "./top-bar";

/** The page around sign-in, and anything else people see without the panel's menu. */
export function GuestLayout({ children }: { children: React.ReactNode }) {
	const panelName = usePanelName();
	return (
		<div className="relative flex min-h-dvh flex-col bg-bg">
			{/* Faint dot grid: the only decoration on the auth screens. */}
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--border-strong)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
			/>
			<header className="relative flex h-14 items-center justify-between px-4 sm:px-6">
				<span className="flex items-center gap-2 text-sm font-semibold tracking-tight">
					<LogoMark />
					{panelName}
				</span>
				<ThemeMenu />
			</header>
			<main className="relative flex flex-1 items-start justify-center px-4 pt-[min(14vh,8rem)] pb-16">
				<div className="w-full max-w-sm">{children}</div>
			</main>
		</div>
	);
}

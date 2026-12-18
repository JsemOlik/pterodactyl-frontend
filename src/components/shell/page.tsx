import type * as React from "react";
import { cn } from "#/lib/utils";

/**
 * Standard page frame inside the app shell. Full-width pages grow on very wide screens; a page that
 * sets its own `max-w-*` (forms, detail pages) keeps that width unless it says otherwise.
 */
export function Page({ className, ...props }: React.ComponentProps<"div">) {
	const ownWidth = /(^|\s)max-w-/.test(className ?? "");
	return (
		<div
			className={cn(
				"mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8",
				!ownWidth && "2xl:max-w-[88rem]",
				className,
			)}
			{...props}
		/>
	);
}

export function PageHeader({
	title,
	description,
	actions,
}: {
	title: React.ReactNode;
	description?: React.ReactNode;
	actions?: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-3">
			<div className="flex min-w-0 flex-col gap-1">
				<h1 className="text-lg font-semibold tracking-tight text-fg">
					{title}
				</h1>
				{description ? (
					<p className="text-sm text-fg-muted">{description}</p>
				) : null}
			</div>
			{actions ? (
				<div className="flex items-center gap-2">{actions}</div>
			) : null}
		</div>
	);
}

/** Empty state: says what's missing and what to do about it. */
export function EmptyState({
	icon,
	title,
	children,
	action,
	className,
}: {
	icon?: React.ReactNode;
	title: React.ReactNode;
	children?: React.ReactNode;
	action?: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong px-6 py-14 text-center",
				className,
			)}
		>
			{icon ? (
				<div className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-fg-subtle shadow-xs [&_svg]:size-5">
					{icon}
				</div>
			) : null}
			<div className="flex max-w-sm flex-col gap-1">
				<h2 className="text-sm font-semibold text-fg">{title}</h2>
				{children ? <p className="text-sm text-fg-muted">{children}</p> : null}
			</div>
			{action}
		</div>
	);
}

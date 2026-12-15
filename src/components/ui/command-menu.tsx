import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Command as Cmdk } from "cmdk";
import { Search } from "lucide-react";
import type * as React from "react";
import { cn } from "#/lib/utils";
import { overlayClass } from "./dialog";

export function Command({
	className,
	...props
}: React.ComponentProps<typeof Cmdk>) {
	return (
		<Cmdk
			data-slot="command"
			className={cn("flex h-full w-full flex-col text-fg", className)}
			{...props}
		/>
	);
}

/**
 * Predictable matching: every typed word must prefix a word in the item's
 * value or keywords. cmdk's default fuzzy scoring surfaces odd matches
 * ("dar" → "Admin / Overview").
 */
export function wordFilter(
	value: string,
	search: string,
	keywords?: string[],
): number {
	const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
	if (terms.length === 0) return 1;
	const words = [value, ...(keywords ?? [])]
		.join(" ")
		.toLowerCase()
		.split(/[\s/]+/);
	return terms.every((term) => words.some((word) => word.startsWith(term)))
		? 1
		: 0;
}

/** ⌘K palette: cmdk inside a Base UI dialog (focus trap, escape, scroll lock). */
export function CommandDialog({
	open,
	onOpenChange,
	title,
	children,
	label,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Accessible dialog title (visually hidden). */
	title: string;
	label?: string;
	children: React.ReactNode;
}) {
	return (
		<BaseDialog.Root open={open} onOpenChange={onOpenChange}>
			<BaseDialog.Portal>
				<BaseDialog.Backdrop className={overlayClass} />
				<BaseDialog.Popup
					className={cn(
						"fixed top-[max(2rem,14vh)] left-1/2 z-50 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden",
						"rounded-xl border border-border bg-surface-raised shadow-popover outline-none",
						"transition-[opacity,scale] duration-150 ease-(--ease-snappy)",
						"data-starting-style:scale-[0.98] data-starting-style:opacity-0 data-ending-style:opacity-0",
					)}
				>
					<BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>
					<Command label={label ?? title} loop filter={wordFilter}>
						{children}
					</Command>
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
	);
}

export function CommandInput({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.Input>) {
	return (
		<div className="flex h-11 items-center gap-2 border-b border-border px-3.5">
			<Search className="size-4 shrink-0 text-fg-subtle" aria-hidden />
			<Cmdk.Input
				data-slot="command-input"
				className={cn(
					"h-full w-full bg-transparent text-base text-fg outline-none placeholder:text-fg-faint focus-visible:outline-none",
					className,
				)}
				{...props}
			/>
		</div>
	);
}

export function CommandList({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.List>) {
	return (
		<Cmdk.List
			data-slot="command-list"
			className={cn(
				"max-h-[min(22rem,60dvh)] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5",
				"h-(--cmdk-list-height) transition-[height] duration-100",
				className,
			)}
			{...props}
		/>
	);
}

export function CommandEmpty({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.Empty>) {
	return (
		<Cmdk.Empty
			className={cn("py-8 text-center text-sm text-fg-muted", className)}
			{...props}
		/>
	);
}

export function CommandGroup({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.Group>) {
	return (
		<Cmdk.Group
			className={cn(
				"[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-fg-subtle",
				className,
			)}
			{...props}
		/>
	);
}

export function CommandItem({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.Item>) {
	return (
		<Cmdk.Item
			className={cn(
				"relative flex h-8 cursor-default items-center gap-2.5 rounded-md px-2 text-sm outline-none select-none",
				"data-[selected=true]:bg-hover data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
				"[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-subtle",
				className,
			)}
			{...props}
		/>
	);
}

export function CommandSeparator({
	className,
	...props
}: React.ComponentProps<typeof Cmdk.Separator>) {
	return (
		<Cmdk.Separator
			className={cn("-mx-1.5 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

export function CommandShortcut({
	className,
	...props
}: React.ComponentProps<"span">) {
	return (
		<span
			className={cn("ml-auto text-xs tracking-wide text-fg-faint", className)}
			{...props}
		/>
	);
}

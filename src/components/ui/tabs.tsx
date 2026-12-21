import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import type * as React from "react";
import { cn } from "#/lib/utils";

export function Tabs({
	className,
	...props
}: React.ComponentProps<typeof BaseTabs.Root>) {
	return (
		<BaseTabs.Root
			data-slot="tabs"
			className={cn("flex flex-col gap-3", className)}
			{...props}
		/>
	);
}

/** Underlined tab strip, the default for page-level sections. */
export function TabsList({
	className,
	children,
	...props
}: React.ComponentProps<typeof BaseTabs.List>) {
	return (
		<BaseTabs.List
			data-slot="tabs-list"
			className={cn(
				"relative z-0 flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
				className,
			)}
			{...props}
		>
			{children}
			<BaseTabs.Indicator className="absolute bottom-0 left-0 -z-1 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-fg transition-[translate,width] duration-200 ease-(--ease-snappy)" />
		</BaseTabs.List>
	);
}

export function TabsTrigger({
	className,
	...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
	return (
		<BaseTabs.Tab
			data-slot="tabs-trigger"
			className={cn(
				"relative -mb-px inline-flex h-9 cursor-pointer items-center gap-1.5 px-2 text-sm whitespace-nowrap text-fg-muted outline-none select-none",
				"hover:text-fg data-active:text-fg data-disabled:pointer-events-none data-disabled:opacity-50",
				"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4",
				className,
			)}
			{...props}
		/>
	);
}

export function TabsContent({
	className,
	...props
}: React.ComponentProps<typeof BaseTabs.Panel>) {
	return (
		<BaseTabs.Panel
			data-slot="tabs-content"
			className={cn("outline-none", className)}
			{...props}
		/>
	);
}

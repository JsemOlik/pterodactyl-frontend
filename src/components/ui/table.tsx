import type * as React from "react";
import { cn } from "#/lib/utils";

/** Table primitives. Pair with @tanstack/react-table for behaviour. */
export function Table({ className, ...props }: React.ComponentProps<"table">) {
	return (
		<div
			data-slot="table-container"
			className="relative w-full overflow-x-auto"
		>
			<table
				data-slot="table"
				className={cn(
					"w-full caption-bottom border-collapse text-sm",
					className,
				)}
				{...props}
			/>
		</div>
	);
}

export function TableHeader({
	className,
	...props
}: React.ComponentProps<"thead">) {
	return (
		<thead
			data-slot="table-header"
			className={cn("[&_tr]:border-b [&_tr]:border-border", className)}
			{...props}
		/>
	);
}

export function TableBody({
	className,
	...props
}: React.ComponentProps<"tbody">) {
	return (
		<tbody
			data-slot="table-body"
			className={cn("[&_tr:last-child]:border-0", className)}
			{...props}
		/>
	);
}

export function TableFooter({
	className,
	...props
}: React.ComponentProps<"tfoot">) {
	return (
		<tfoot
			data-slot="table-footer"
			className={cn(
				"border-t border-border bg-surface-sunken font-medium",
				className,
			)}
			{...props}
		/>
	);
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
	return (
		<tr
			data-slot="table-row"
			className={cn(
				"border-b border-border transition-colors duration-75 hover:bg-hover data-selected:bg-accent-soft",
				className,
			)}
			{...props}
		/>
	);
}

export function TableHead({ className, ...props }: React.ComponentProps<"th">) {
	return (
		<th
			data-slot="table-head"
			className={cn(
				"h-10 px-4 text-left align-middle text-xs font-medium whitespace-nowrap text-fg-subtle",
				"[&:has([role=checkbox])]:w-8 [&:has([role=checkbox])]:pr-0",
				className,
			)}
			{...props}
		/>
	);
}

export function TableCell({ className, ...props }: React.ComponentProps<"td">) {
	return (
		<td
			data-slot="table-cell"
			className={cn(
				"h-12 px-4 py-2.5 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
				className,
			)}
			{...props}
		/>
	);
}

export function TableCaption({
	className,
	...props
}: React.ComponentProps<"caption">) {
	return (
		<caption
			data-slot="table-caption"
			className={cn("mt-3 text-xs text-fg-muted", className)}
			{...props}
		/>
	);
}

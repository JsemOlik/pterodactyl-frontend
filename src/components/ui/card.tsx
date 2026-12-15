import type * as React from "react";
import { cn } from "#/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card"
			className={cn(
				"rounded-lg border border-border bg-surface shadow-xs",
				className,
			)}
			{...props}
		/>
	);
}

export function CardHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-header"
			className={cn("flex flex-col gap-0.5 px-4 pt-4 pb-3", className)}
			{...props}
		/>
	);
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
	return (
		<h3
			data-slot="card-title"
			className={cn("text-sm font-semibold text-fg", className)}
			{...props}
		/>
	);
}

export function CardDescription({
	className,
	...props
}: React.ComponentProps<"p">) {
	return (
		<p
			data-slot="card-description"
			className={cn("text-xs text-fg-muted", className)}
			{...props}
		/>
	);
}

export function CardContent({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-content"
			className={cn("px-4 pb-4", className)}
			{...props}
		/>
	);
}

export function CardFooter({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-footer"
			className={cn(
				"flex items-center gap-2 rounded-b-lg border-t border-border bg-surface-sunken/60 px-4 py-2.5",
				className,
			)}
			{...props}
		/>
	);
}

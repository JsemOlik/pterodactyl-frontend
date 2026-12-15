import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import type * as React from "react";
import { cn } from "#/lib/utils";
import { type ButtonProps, buttonVariants } from "./button";
import { overlayClass } from "./dialog";

export const AlertDialog = BaseAlertDialog.Root;
export const AlertDialogTrigger = BaseAlertDialog.Trigger;

export function AlertDialogContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof BaseAlertDialog.Popup>) {
	return (
		<BaseAlertDialog.Portal>
			<BaseAlertDialog.Backdrop className={overlayClass} />
			<BaseAlertDialog.Popup
				data-slot="alert-dialog-content"
				className={cn(
					"fixed top-[max(3rem,18vh)] left-1/2 z-50 flex w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 flex-col",
					"rounded-xl border border-border bg-surface-raised text-fg shadow-popover outline-none",
					"transition-[opacity,scale] duration-150 ease-(--ease-snappy)",
					"data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.98] data-ending-style:opacity-0",
					className,
				)}
				{...props}
			>
				{children}
			</BaseAlertDialog.Popup>
		</BaseAlertDialog.Portal>
	);
}

export function AlertDialogHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-dialog-header"
			className={cn("flex flex-col gap-1.5 px-5 pt-5 pb-4", className)}
			{...props}
		/>
	);
}

export function AlertDialogFooter({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-dialog-footer"
			className={cn(
				"flex flex-col-reverse gap-2 rounded-b-xl border-t border-border bg-surface-sunken/50 px-5 py-3 sm:flex-row sm:justify-end",
				className,
			)}
			{...props}
		/>
	);
}

export function AlertDialogTitle({
	className,
	...props
}: React.ComponentProps<typeof BaseAlertDialog.Title>) {
	return (
		<BaseAlertDialog.Title
			className={cn("text-base font-semibold", className)}
			{...props}
		/>
	);
}

export function AlertDialogDescription({
	className,
	...props
}: React.ComponentProps<typeof BaseAlertDialog.Description>) {
	return (
		<BaseAlertDialog.Description
			className={cn("text-sm text-fg-muted", className)}
			{...props}
		/>
	);
}

/** Closes the dialog. Use for the dismissive action. */
export function AlertDialogCancel({
	className,
	variant = "secondary",
	size,
	...props
}: React.ComponentProps<typeof BaseAlertDialog.Close> &
	Pick<ButtonProps, "variant" | "size">) {
	return (
		<BaseAlertDialog.Close
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	);
}

/** The confirming action. Defaults to the danger style; close it yourself once done. */
export function AlertDialogAction({
	className,
	variant = "danger",
	size,
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	);
}

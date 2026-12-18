import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "#/lib/utils";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;
export const DialogPortal = BaseDialog.Portal;

export const overlayClass = cn(
	"fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] supports-[-webkit-touch-callout:none]:absolute",
	"transition-opacity duration-300 ease-(--ease-enter) data-ending-style:duration-200 data-ending-style:ease-(--ease-exit)",
	"data-starting-style:opacity-0 data-ending-style:opacity-0",
);

/** Centered panels rise and grow into place, then drop back and fade on the way out. */
export const dialogMotion = cn(
	"transition-[opacity,scale,translate] duration-300 ease-(--ease-enter)",
	"data-starting-style:translate-y-3 data-starting-style:scale-95 data-starting-style:opacity-0",
	"data-ending-style:translate-y-1.5 data-ending-style:scale-[0.97] data-ending-style:opacity-0",
	"data-ending-style:duration-150 data-ending-style:ease-(--ease-exit)",
);

export function DialogBackdrop({
	className,
	...props
}: React.ComponentProps<typeof BaseDialog.Backdrop>) {
	return (
		<BaseDialog.Backdrop
			data-slot="dialog-backdrop"
			className={cn(overlayClass, className)}
			{...props}
		/>
	);
}

export type DialogContentProps = React.ComponentProps<
	typeof BaseDialog.Popup
> & {
	/** Render the top-right close button. Defaults to true. */
	showClose?: boolean;
};

export function DialogContent({
	className,
	children,
	showClose = true,
	...props
}: DialogContentProps) {
	const { t } = useTranslation();
	return (
		<DialogPortal>
			<DialogBackdrop />
			<BaseDialog.Popup
				data-slot="dialog-content"
				className={cn(
					"fixed top-[max(3rem,12vh)] left-1/2 z-50 flex max-h-[calc(100dvh-6rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 flex-col",
					"rounded-xl border border-border bg-surface-raised text-fg shadow-popover outline-none",
					dialogMotion,
					className,
				)}
				{...props}
			>
				{children}
				{showClose ? (
					<BaseDialog.Close
						aria-label={t("common.close")}
						className="absolute top-3 right-3 inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-hover hover:text-fg"
					>
						<X className="size-4" />
					</BaseDialog.Close>
				) : null}
			</BaseDialog.Popup>
		</DialogPortal>
	);
}

export function DialogHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-header"
			className={cn("flex flex-col gap-1 px-5 pt-5 pb-3 pr-12", className)}
			{...props}
		/>
	);
}

export function DialogBody({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-body"
			className={cn("min-h-0 overflow-y-auto px-5 pb-4", className)}
			{...props}
		/>
	);
}

export function DialogFooter({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-footer"
			className={cn(
				"flex flex-col-reverse gap-2 rounded-b-xl border-t border-border bg-surface-sunken/50 px-5 py-3 sm:flex-row sm:justify-end",
				className,
			)}
			{...props}
		/>
	);
}

export function DialogTitle({
	className,
	...props
}: React.ComponentProps<typeof BaseDialog.Title>) {
	return (
		<BaseDialog.Title
			data-slot="dialog-title"
			className={cn("text-base font-semibold text-fg", className)}
			{...props}
		/>
	);
}

export function DialogDescription({
	className,
	...props
}: React.ComponentProps<typeof BaseDialog.Description>) {
	return (
		<BaseDialog.Description
			data-slot="dialog-description"
			className={cn("text-sm text-fg-muted", className)}
			{...props}
		/>
	);
}

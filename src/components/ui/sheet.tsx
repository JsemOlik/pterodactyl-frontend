import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "#/lib/utils";
import { overlayClass } from "./dialog";

export const Sheet = BaseDialog.Root;
export const SheetTrigger = BaseDialog.Trigger;
export const SheetClose = BaseDialog.Close;

const sideClass = {
	left: "inset-y-0 left-0 h-dvh w-[min(18rem,85vw)] border-r data-starting-style:-translate-x-full data-ending-style:-translate-x-full",
	right:
		"inset-y-0 right-0 h-dvh w-[min(24rem,90vw)] border-l data-starting-style:translate-x-full data-ending-style:translate-x-full",
	bottom:
		"inset-x-0 bottom-0 max-h-[85dvh] rounded-t-xl border-t data-starting-style:translate-y-full data-ending-style:translate-y-full",
} as const;

export type SheetContentProps = React.ComponentProps<
	typeof BaseDialog.Popup
> & {
	side?: keyof typeof sideClass;
	showClose?: boolean;
};

export function SheetContent({
	className,
	children,
	side = "right",
	showClose = true,
	...props
}: SheetContentProps) {
	const { t } = useTranslation();
	return (
		<BaseDialog.Portal>
			<BaseDialog.Backdrop className={overlayClass} />
			<BaseDialog.Popup
				data-slot="sheet-content"
				data-side={side}
				className={cn(
					"fixed z-50 flex flex-col border-border bg-surface text-fg shadow-popover outline-none",
					"transition-transform duration-[400ms] ease-(--ease-enter) data-ending-style:duration-200 data-ending-style:ease-(--ease-exit)",
					sideClass[side],
					className,
				)}
				{...props}
			>
				{children}
				{showClose ? (
					<BaseDialog.Close
						aria-label={t("common.close")}
						className="absolute top-2.5 right-2.5 inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-hover hover:text-fg"
					>
						<X className="size-4" />
					</BaseDialog.Close>
				) : null}
			</BaseDialog.Popup>
		</BaseDialog.Portal>
	);
}

export function SheetHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			className={cn("flex flex-col gap-1 px-4 pt-4 pb-3 pr-12", className)}
			{...props}
		/>
	);
}

export function SheetTitle({
	className,
	...props
}: React.ComponentProps<typeof BaseDialog.Title>) {
	return (
		<BaseDialog.Title
			className={cn("text-sm font-semibold", className)}
			{...props}
		/>
	);
}

export function SheetDescription({
	className,
	...props
}: React.ComponentProps<typeof BaseDialog.Description>) {
	return (
		<BaseDialog.Description
			className={cn("text-xs text-fg-muted", className)}
			{...props}
		/>
	);
}

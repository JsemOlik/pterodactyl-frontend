import { Popover as BasePopover } from "@base-ui/react/popover";
import type * as React from "react";
import { popupClass } from "#/components/ui/dropdown-menu";
import { cn } from "#/lib/utils";

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;

/** A floating panel with the same look as menus and selects. */
export function PopoverContent({
	className,
	sideOffset = 8,
	align = "center",
	side,
	children,
	...props
}: React.ComponentProps<typeof BasePopover.Popup> &
	Pick<
		React.ComponentProps<typeof BasePopover.Positioner>,
		"sideOffset" | "align" | "side"
	>) {
	return (
		<BasePopover.Portal>
			<BasePopover.Positioner
				className="z-50 outline-none"
				sideOffset={sideOffset}
				align={align}
				side={side}
			>
				<BasePopover.Popup
					data-slot="popover-content"
					className={cn(
						popupClass,
						"max-h-(--available-height) overflow-auto p-0",
						className,
					)}
					{...props}
				>
					{children}
				</BasePopover.Popup>
			</BasePopover.Positioner>
		</BasePopover.Portal>
	);
}

export function PopoverTitle({
	className,
	...props
}: React.ComponentProps<typeof BasePopover.Title>) {
	return (
		<BasePopover.Title
			className={cn("text-sm font-semibold text-fg", className)}
			{...props}
		/>
	);
}

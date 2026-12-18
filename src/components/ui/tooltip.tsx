import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type * as React from "react";
import { cn } from "#/lib/utils";

export function TooltipProvider({
	delay = 400,
	...props
}: React.ComponentProps<typeof BaseTooltip.Provider>) {
	return <BaseTooltip.Provider delay={delay} {...props} />;
}

export const TooltipRoot = BaseTooltip.Root;
export const TooltipTrigger = BaseTooltip.Trigger;

export function TooltipContent({
	className,
	side = "top",
	sideOffset = 6,
	align,
	...props
}: React.ComponentProps<typeof BaseTooltip.Popup> &
	Pick<
		React.ComponentProps<typeof BaseTooltip.Positioner>,
		"side" | "sideOffset" | "align"
	>) {
	return (
		<BaseTooltip.Portal>
			<BaseTooltip.Positioner
				className="z-50"
				side={side}
				sideOffset={sideOffset}
				align={align}
			>
				<BaseTooltip.Popup
					data-slot="tooltip-content"
					className={cn(
						"flex items-center gap-2 rounded-md bg-gray-900 px-2 py-1 text-xs text-gray-50 shadow-popover dark:bg-gray-800",
						"origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-(--ease-enter)",
						"data-starting-style:scale-90 data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-75 data-instant:transition-none",
						className,
					)}
					{...props}
				/>
			</BaseTooltip.Positioner>
		</BaseTooltip.Portal>
	);
}

/**
 * Convenience wrapper: `<Tooltip content="Copy"><Button … /></Tooltip>`.
 * The child must accept a ref and props (any of our ui components do).
 */
export function Tooltip({
	content,
	children,
	side,
	shortcut,
}: {
	content: React.ReactNode;
	children: React.ReactElement;
	side?: React.ComponentProps<typeof TooltipContent>["side"];
	shortcut?: string;
}) {
	return (
		<TooltipRoot>
			<TooltipTrigger render={children} />
			<TooltipContent side={side}>
				{content}
				{shortcut ? (
					<kbd className="font-sans text-2xs text-gray-400">{shortcut}</kbd>
				) : null}
			</TooltipContent>
		</TooltipRoot>
	);
}

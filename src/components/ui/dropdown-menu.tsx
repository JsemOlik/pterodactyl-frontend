import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { Menu } from "@base-ui/react/menu";
import { Check, ChevronRight } from "lucide-react";
import type * as React from "react";
import { cn } from "#/lib/utils";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;
export const DropdownMenuGroup = Menu.Group;
export const DropdownMenuRadioGroup = Menu.RadioGroup;
export const DropdownMenuSub = Menu.SubmenuRoot;

/** Shared look for every floating panel (menus, selects, popovers). */
export const popupClass = cn(
	"min-w-40 rounded-lg border border-border bg-surface-raised p-1 text-sm text-fg shadow-popover outline-none",
	"origin-(--transform-origin) transition-[opacity,scale] duration-200 ease-(--ease-enter)",
	"data-starting-style:scale-90 data-starting-style:opacity-0",
	"data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-100 data-ending-style:ease-(--ease-exit)",
);

export const itemClass = cn(
	"relative flex h-7 cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none",
	"data-highlighted:bg-hover data-highlighted:text-fg",
	"data-disabled:pointer-events-none data-disabled:opacity-50",
	"[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-subtle",
);

export function DropdownMenuContent({
	className,
	sideOffset = 6,
	align = "start",
	side,
	children,
	...props
}: React.ComponentProps<typeof Menu.Popup> &
	Pick<
		React.ComponentProps<typeof Menu.Positioner>,
		"sideOffset" | "align" | "side"
	>) {
	return (
		<Menu.Portal>
			<Menu.Positioner
				className="z-50 outline-none"
				sideOffset={sideOffset}
				align={align}
				side={side}
			>
				<Menu.Popup
					data-slot="dropdown-menu-content"
					className={cn(popupClass, className)}
					{...props}
				>
					{children}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	);
}

export function DropdownMenuItem({
	className,
	variant,
	...props
}: React.ComponentProps<typeof Menu.Item> & { variant?: "danger" }) {
	return (
		<Menu.Item
			data-slot="dropdown-menu-item"
			className={cn(
				itemClass,
				variant === "danger" &&
					"text-danger data-highlighted:bg-danger-soft data-highlighted:text-danger [&_svg]:text-danger",
				className,
			)}
			{...props}
		/>
	);
}

export function DropdownMenuRadioItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof Menu.RadioItem>) {
	return (
		<Menu.RadioItem className={cn(itemClass, "pr-7", className)} {...props}>
			{children}
			<Menu.RadioItemIndicator className="absolute right-2 flex">
				<Check className="text-fg!" />
			</Menu.RadioItemIndicator>
		</Menu.RadioItem>
	);
}

export function DropdownMenuCheckboxItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof Menu.CheckboxItem>) {
	return (
		<Menu.CheckboxItem className={cn(itemClass, "pr-7", className)} {...props}>
			{children}
			<Menu.CheckboxItemIndicator className="absolute right-2 flex">
				<Check className="text-fg!" />
			</Menu.CheckboxItemIndicator>
		</Menu.CheckboxItem>
	);
}

export function DropdownMenuSubTrigger({
	className,
	children,
	...props
}: React.ComponentProps<typeof Menu.SubmenuTrigger>) {
	return (
		<Menu.SubmenuTrigger
			className={cn(itemClass, "data-popup-open:bg-hover", className)}
			{...props}
		>
			{children}
			<ChevronRight className="ml-auto" />
		</Menu.SubmenuTrigger>
	);
}

export function DropdownMenuLabel({
	className,
	...props
}: React.ComponentProps<typeof Menu.GroupLabel>) {
	return (
		<Menu.GroupLabel
			className={cn("px-2 pt-1.5 pb-1 text-xs text-fg-subtle", className)}
			{...props}
		/>
	);
}

export function DropdownMenuSeparator({
	className,
	...props
}: React.ComponentProps<typeof Menu.Separator>) {
	return (
		<Menu.Separator
			className={cn("-mx-1 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

export function DropdownMenuShortcut({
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

/** A menu that opens where the trigger is right-clicked (or long-pressed); takes the same items as DropdownMenu. */
export const ContextMenu = BaseContextMenu.Root;
export const ContextMenuTrigger = BaseContextMenu.Trigger;

export function ContextMenuContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof BaseContextMenu.Popup>) {
	return (
		<BaseContextMenu.Portal>
			<BaseContextMenu.Positioner className="z-50 outline-none">
				<BaseContextMenu.Popup
					data-slot="context-menu-content"
					className={cn(popupClass, className)}
					{...props}
				>
					{children}
				</BaseContextMenu.Popup>
			</BaseContextMenu.Positioner>
		</BaseContextMenu.Portal>
	);
}

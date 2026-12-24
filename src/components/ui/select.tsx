import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import type * as React from "react";
import { cn } from "#/lib/utils";
import { itemClass, popupClass } from "./dropdown-menu";
import { inputClass } from "./input";

export const Select = BaseSelect.Root;
export const SelectGroup = BaseSelect.Group;

export function SelectTrigger({
	className,
	placeholder,
	...props
}: React.ComponentProps<typeof BaseSelect.Trigger> & {
	placeholder?: string;
}) {
	return (
		<BaseSelect.Trigger
			data-slot="select-trigger"
			className={cn(
				inputClass,
				"flex h-8 cursor-pointer items-center justify-between gap-2 text-left data-popup-open:border-accent",
				className,
			)}
			{...props}
		>
			<BaseSelect.Value
				className="truncate data-placeholder:text-placeholder"
				placeholder={placeholder}
			/>
			<BaseSelect.Icon className="flex text-fg-subtle">
				<ChevronsUpDown className="size-3.5" />
			</BaseSelect.Icon>
		</BaseSelect.Trigger>
	);
}

export function SelectContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof BaseSelect.Popup>) {
	return (
		<BaseSelect.Portal>
			<BaseSelect.Positioner
				className="z-50 outline-none select-none"
				sideOffset={4}
				alignItemWithTrigger={false}
			>
				<BaseSelect.Popup
					data-slot="select-content"
					className={cn(
						popupClass,
						// A shorter popup shrinks the list, which then scrolls.
						"flex min-w-(--anchor-width) flex-col",
						className,
					)}
					{...props}
				>
					<BaseSelect.List className="max-h-(--available-height) min-h-0 overflow-y-auto">
						{children}
					</BaseSelect.List>
				</BaseSelect.Popup>
			</BaseSelect.Positioner>
		</BaseSelect.Portal>
	);
}

export function SelectItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof BaseSelect.Item>) {
	return (
		<BaseSelect.Item
			data-slot="select-item"
			className={cn(itemClass, "pr-7", className)}
			{...props}
		>
			<BaseSelect.ItemText className="truncate">{children}</BaseSelect.ItemText>
			<BaseSelect.ItemIndicator className="absolute right-2 flex">
				<Check className="text-fg!" />
			</BaseSelect.ItemIndicator>
		</BaseSelect.Item>
	);
}

export function SelectLabel({
	className,
	...props
}: React.ComponentProps<typeof BaseSelect.GroupLabel>) {
	return (
		<BaseSelect.GroupLabel
			className={cn("px-2 pt-1.5 pb-1 text-xs text-fg-subtle", className)}
			{...props}
		/>
	);
}

export function SelectSeparator({
	className,
	...props
}: React.ComponentProps<typeof BaseSelect.Separator>) {
	return (
		<BaseSelect.Separator
			className={cn("-mx-1 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

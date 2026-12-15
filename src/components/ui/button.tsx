import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "#/lib/utils";

export const buttonVariants = cva(
	[
		"relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium select-none",
		"transition-[background-color,border-color,color,box-shadow] duration-100",
		"disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
		"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	],
	{
		variants: {
			variant: {
				primary:
					"bg-accent text-accent-fg shadow-[inset_0_1px_0_oklch(1_0_0/0.12)] hover:bg-accent-hover",
				secondary:
					"border border-border-strong bg-surface text-fg shadow-xs hover:bg-surface-sunken data-popup-open:bg-surface-sunken dark:bg-surface-raised dark:hover:bg-hover",
				ghost:
					"text-fg-muted hover:bg-hover hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg",
				danger: "bg-danger text-white hover:bg-danger-hover",
				link: "text-accent underline-offset-4 hover:underline",
			},
			size: {
				sm: "h-7 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
				md: "h-8 px-3 text-sm",
				lg: "h-9 px-4 text-sm",
				icon: "size-8",
				"icon-sm": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
			},
		},
		compoundVariants: [{ variant: "link", class: "h-auto px-0" }],
		defaultVariants: { variant: "secondary", size: "md" },
	},
);

export type ButtonProps = React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants>;

export function Button({
	className,
	variant,
	size,
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			data-slot="button"
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	);
}

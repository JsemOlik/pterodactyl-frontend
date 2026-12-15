import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "#/lib/utils";

export const badgeVariants = cva(
	"inline-flex h-5 shrink-0 items-center gap-1 rounded-sm px-1.5 text-2xs font-medium whitespace-nowrap [&_svg]:size-3",
	{
		variants: {
			variant: {
				neutral: "bg-active text-fg-muted",
				outline: "border border-border-strong text-fg-muted",
				accent: "bg-accent-soft text-accent-soft-fg",
				success: "bg-success-soft text-success-soft-fg",
				warning: "bg-warning-soft text-warning-soft-fg",
				danger: "bg-danger-soft text-danger-soft-fg",
			},
		},
		defaultVariants: { variant: "neutral" },
	},
);

export type BadgeProps = React.ComponentProps<"span"> &
	VariantProps<typeof badgeVariants> & {
		/** Show a leading status dot in the badge colour. */
		dot?: boolean;
	};

export function Badge({
	className,
	variant,
	dot,
	children,
	...props
}: BadgeProps) {
	return (
		<span
			data-slot="badge"
			className={cn(badgeVariants({ variant }), className)}
			{...props}
		>
			{dot ? (
				<span aria-hidden className="size-1.5 rounded-full bg-current" />
			) : null}
			{children}
		</span>
	);
}

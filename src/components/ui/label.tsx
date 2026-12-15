import type * as React from "react";
import { cn } from "#/lib/utils";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
	return (
		// biome-ignore lint/a11y/noLabelWithoutControl: callers pass htmlFor or nest the control.
		<label
			data-slot="label"
			className={cn(
				"inline-flex items-center gap-1.5 text-xs font-medium text-fg select-none",
				"peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}

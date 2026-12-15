import type * as React from "react";
import { cn } from "#/lib/utils";

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
	return (
		<kbd
			data-slot="kbd"
			className={cn(
				"inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border bg-surface-sunken px-1 font-sans text-2xs font-medium text-fg-subtle",
				className,
			)}
			{...props}
		/>
	);
}

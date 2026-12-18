import { Input as BaseInput } from "@base-ui/react/input";
import type * as React from "react";
import { cn } from "#/lib/utils";

export const inputClass = cn(
	"w-full min-w-0 rounded-md border border-input bg-surface px-2.5 text-sm text-fg shadow-xs",
	"placeholder:text-placeholder transition-[border-color,box-shadow] duration-100",
	"outline-none focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-ring/40",
	"aria-invalid:border-danger data-invalid:border-danger",
	"disabled:cursor-not-allowed disabled:opacity-50 dark:bg-surface-raised",
);

export function Input({
	className,
	...props
}: React.ComponentProps<typeof BaseInput>) {
	return (
		<BaseInput
			data-slot="input"
			className={cn(
				inputClass,
				"h-8 file:mr-2 file:border-0 file:bg-transparent file:text-sm",
				className,
			)}
			{...props}
		/>
	);
}

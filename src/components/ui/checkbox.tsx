import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import type * as React from "react";
import { cn } from "#/lib/utils";

export function Checkbox({
	className,
	...props
}: React.ComponentProps<typeof BaseCheckbox.Root>) {
	return (
		<BaseCheckbox.Root
			data-slot="checkbox"
			className={cn(
				"peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-border-strong bg-surface shadow-xs",
				"transition-colors duration-100 dark:bg-surface-raised",
				"data-checked:border-accent data-checked:bg-accent data-checked:text-accent-fg",
				"data-indeterminate:border-accent data-indeterminate:bg-accent data-indeterminate:text-accent-fg",
				"data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-danger",
				className,
			)}
			{...props}
		>
			<BaseCheckbox.Indicator
				className="flex data-unchecked:hidden"
				render={(indicatorProps, state) => (
					<span {...indicatorProps}>
						{state.indeterminate ? (
							<Minus className="size-3" strokeWidth={3} />
						) : (
							<Check className="size-3" strokeWidth={3} />
						)}
					</span>
				)}
			/>
		</BaseCheckbox.Root>
	);
}

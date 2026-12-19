import { Progress as BaseProgress } from "@base-ui/react/progress";
import type * as React from "react";
import { cn } from "#/lib/utils";

/** A thin bar for how far along something is. Pass `value={null}` while that isn't known yet. */
export function Progress({
	className,
	value,
	max = 100,
	...props
}: Omit<React.ComponentProps<typeof BaseProgress.Root>, "children">) {
	return (
		<BaseProgress.Root
			data-slot="progress"
			value={value}
			max={max}
			className={cn("w-full", className)}
			{...props}
		>
			<BaseProgress.Track className="block h-1.5 w-full overflow-hidden rounded-full bg-active">
				<BaseProgress.Indicator className="block h-full rounded-full bg-progress transition-[width] duration-300 ease-out data-indeterminate:w-1/3 data-indeterminate:animate-pulse" />
			</BaseProgress.Track>
		</BaseProgress.Root>
	);
}

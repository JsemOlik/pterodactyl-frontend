import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type * as React from "react";
import { cn } from "#/lib/utils";

export function Switch({
	className,
	...props
}: React.ComponentProps<typeof BaseSwitch.Root>) {
	return (
		<BaseSwitch.Root
			data-slot="switch"
			className={cn(
				"peer relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full p-0.5",
				"bg-gray-300 transition-colors duration-150 dark:bg-gray-700",
				"data-checked:bg-accent data-disabled:cursor-not-allowed data-disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<BaseSwitch.Thumb className="block size-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-(--ease-snappy) data-checked:translate-x-3.5" />
		</BaseSwitch.Root>
	);
}

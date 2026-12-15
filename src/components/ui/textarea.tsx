import type * as React from "react";
import { cn } from "#/lib/utils";
import { inputClass } from "./input";

export function Textarea({
	className,
	...props
}: React.ComponentProps<"textarea">) {
	return (
		<textarea
			data-slot="textarea"
			className={cn(
				inputClass,
				"min-h-20 resize-y py-1.5 leading-5",
				className,
			)}
			{...props}
		/>
	);
}

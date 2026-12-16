import { cn } from "#/lib/utils";

/** A row of route links styled as tabs; give each `Link` `tabLinkClass`. */
export function TabNav({ className, ...props }: React.ComponentProps<"nav">) {
	return (
		<nav
			className={cn(
				"flex items-center gap-1 overflow-x-auto border-b border-border",
				className,
			)}
			{...props}
		/>
	);
}

/** TanStack Router marks the active link with `data-status="active"`. */
export const tabLinkClass = cn(
	"-mb-px inline-flex h-9 items-center gap-1.5 border-b-2 border-transparent px-2 text-sm whitespace-nowrap text-fg-muted outline-none hover:text-fg [&_svg]:size-4",
	"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring",
	"data-[status=active]:border-fg data-[status=active]:text-fg",
);

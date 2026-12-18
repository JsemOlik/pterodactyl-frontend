import { cn } from "#/lib/utils";

/**
 * A row of route links styled as tabs; give each `Link` `tabLinkClass`. Scrolls sideways on narrow screens,
 * without a scrollbar. The bottom line is drawn inside the row, so tabs never overflow it vertically, which
 * would show a scrollbar on Windows.
 */
export function TabNav({ className, ...props }: React.ComponentProps<"nav">) {
	return (
		<nav
			className={cn(
				"flex items-center gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
				className,
			)}
			{...props}
		/>
	);
}

/** TanStack Router marks the active link with `data-status="active"`. */
export const tabLinkClass = cn(
	"inline-flex h-9 shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2 text-sm whitespace-nowrap text-fg-muted outline-none hover:text-fg [&_svg]:size-4",
	"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
	"data-[status=active]:border-fg data-[status=active]:text-fg",
);

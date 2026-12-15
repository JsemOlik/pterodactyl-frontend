import type { EggTag } from "#/api/generated/types.gen";
import { Badge } from "#/components/ui/badge";

/** A tag, with a dot in its color when it has one. */
export function TagBadge({ tag }: { tag: Pick<EggTag, "name" | "color"> }) {
	return (
		<Badge variant="outline" className="gap-1.5">
			{tag.color ? (
				<span
					aria-hidden
					className="size-2 rounded-full"
					style={{ backgroundColor: tag.color }}
				/>
			) : null}
			{tag.name}
		</Badge>
	);
}

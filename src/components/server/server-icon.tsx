import type { MyServer } from "#/api/generated/types.gen";
import { gameIcon } from "#/lib/game-icons";
import { cn } from "#/lib/utils";

/**
 * The server's own icon, else its game's (from the egg), else the first letter of its name. Decorative:
 * the name is always shown beside it. An image gets no background, so a transparent icon stays transparent.
 */
export function ServerIcon({
	server,
	className,
}: {
	server: Pick<MyServer, "name" | "icon" | "egg" | "egg_features">;
	className?: string;
}) {
	const frame = cn(
		"flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg",
		className,
	);
	const src = server.icon ?? gameIcon(server.egg, server.egg_features);
	if (src) {
		return (
			<img
				src={src}
				alt=""
				draggable={false}
				className={cn(frame, "object-cover")}
			/>
		);
	}
	return (
		<span
			aria-hidden="true"
			className={cn(
				frame,
				"bg-accent-soft font-semibold text-accent-soft-fg uppercase select-none",
			)}
		>
			{Array.from(server.name.trim())[0] ?? "?"}
		</span>
	);
}

import type { MyServer } from "#/api/generated/types.gen";
import { eggIconClass, eggIconUrl } from "#/lib/egg-icons";
import { cn } from "#/lib/utils";

/**
 * The server's own icon, else the egg icon, else the first letter of its name. Decorative:
 * the name is always shown beside it. An image gets no background, so a transparent icon stays transparent.
 */
export function ServerIcon({
	server,
	className,
}: {
	server: Pick<MyServer, "name" | "icon" | "egg_icon">;
	className?: string;
}) {
	const frame = cn(
		"flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg",
		className,
	);
	const src = server.icon ?? eggIconUrl(server.egg_icon);
	if (src) {
		return (
			<img
				src={src}
				alt=""
				draggable={false}
				className={cn(
					frame,
					"object-cover",
					!server.icon && eggIconClass(server.egg_icon),
				)}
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

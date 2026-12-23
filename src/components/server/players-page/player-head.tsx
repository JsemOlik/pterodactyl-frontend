import { UserRound } from "lucide-react";
import { useState } from "react";
import { headUrl } from "#/lib/players";

const SIZE = 28;

/** A Minecraft player's head, or an icon when there's none. Decorative: the name is always next to it. */
export function PlayerHead({ name }: { name: string }) {
	const [failed, setFailed] = useState(false);
	const url = failed ? null : headUrl(name, SIZE);
	return (
		<span
			aria-hidden
			style={{ width: SIZE, height: SIZE }}
			className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-active text-fg-muted"
		>
			{url ? (
				<img
					src={url}
					alt=""
					width={SIZE}
					height={SIZE}
					loading="lazy"
					referrerPolicy="no-referrer"
					onError={() => setFailed(true)}
					className="size-full [image-rendering:pixelated]"
				/>
			) : (
				<UserRound className="size-4" />
			)}
		</span>
	);
}

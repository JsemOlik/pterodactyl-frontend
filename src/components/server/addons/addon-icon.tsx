import { Puzzle } from "lucide-react";
import { useState } from "react";
import { cn } from "#/lib/utils";

/** An add-on's icon from its site, or a puzzle piece when it has none or it doesn't load. */
export function AddonIcon({
	url,
	className,
}: {
	url: string | null | undefined;
	className?: string;
}) {
	const [failed, setFailed] = useState<string>();
	return (
		<span
			className={cn(
				"flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-sunken text-fg-subtle",
				className,
			)}
		>
			{url && url !== failed ? (
				<img
					src={url}
					alt=""
					loading="lazy"
					referrerPolicy="no-referrer"
					className="size-full object-cover"
					onError={() => setFailed(url)}
				/>
			) : (
				<Puzzle className="size-5" />
			)}
		</span>
	);
}

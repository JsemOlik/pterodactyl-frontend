import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { gravatarHash, gravatarUrl, initials } from "#/lib/gravatar";
import { cn } from "#/lib/utils";

/**
 * A user's Gravatar, or their initials when they don't have one (or until it loads). Decorative: the name
 * is always shown next to it.
 */
export function UserAvatar({
	email,
	name,
	size = 32,
	className,
}: {
	email: string;
	name: string;
	/** In CSS pixels. */
	size?: number;
	className?: string;
}) {
	const [hash, setHash] = useState<string | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		let current = true;
		setFailed(false);
		gravatarHash(email).then((value) => {
			if (current) setHash(value);
		});
		return () => {
			current = false;
		};
	}, [email]);

	const letters = initials(name);
	return (
		<span
			aria-hidden
			style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38) }}
			className={cn(
				"relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-active font-semibold text-fg-muted select-none",
				className,
			)}
		>
			{letters || <UserRound className="size-1/2" />}
			{hash && !failed ? (
				<img
					src={gravatarUrl(hash, size)}
					alt=""
					loading="lazy"
					referrerPolicy="no-referrer"
					onError={() => setFailed(true)}
					className="absolute inset-0 size-full object-cover"
				/>
			) : null}
		</span>
	);
}

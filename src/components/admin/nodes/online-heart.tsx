import { Heart, HeartPulse, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	TooltipContent,
	TooltipRoot,
	TooltipTrigger,
} from "#/components/ui/tooltip";

/** A beating green heart while the node's Wings answers, an empty red one when it doesn't, as in Pterodactyl 1.x. */
export function OnlineHeart({ online }: { online: boolean | undefined }) {
	const { t } = useTranslation();
	const label = t(
		online === undefined
			? "admin.node.checking"
			: online
				? "admin.node.online"
				: "admin.node.offline",
	);
	return (
		<TooltipRoot>
			<TooltipTrigger
				render={
					<span
						role="img"
						aria-label={label}
						className="mr-2.5 inline-flex align-middle [&_svg]:size-4"
					/>
				}
			>
				{online === undefined ? (
					<RefreshCw className="text-fg-subtle motion-safe:animate-spin" />
				) : online ? (
					<HeartPulse className="text-success motion-safe:animate-heartbeat" />
				) : (
					<Heart className="text-danger" />
				)}
			</TooltipTrigger>
			<TooltipContent>{label}</TooltipContent>
		</TooltipRoot>
	);
}

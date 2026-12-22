import { useTranslation } from "react-i18next";
import {
	TooltipContent,
	TooltipRoot,
	TooltipTrigger,
} from "#/components/ui/tooltip";
import { cn } from "#/lib/utils";

/** Green while the node's Wings answers, red when it doesn't, grey until that's known. */
export function OnlineDot({ online }: { online: boolean | undefined }) {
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
						className={cn(
							"mr-2.5 inline-block size-2 shrink-0 rounded-full align-middle",
							online === undefined
								? "animate-pulse bg-fg-subtle"
								: online
									? "bg-success"
									: "bg-danger",
						)}
					/>
				}
			/>
			<TooltipContent>{label}</TooltipContent>
		</TooltipRoot>
	);
}

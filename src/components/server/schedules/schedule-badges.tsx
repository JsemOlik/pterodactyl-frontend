import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Schedule } from "#/api/generated/types.gen";
import { Badge } from "#/components/ui/badge";

/** Whether a schedule is running, switched off, or waits for the server. */
export function ScheduleBadges({ schedule }: { schedule: Schedule }) {
	const { t } = useTranslation();
	return (
		<>
			{schedule.is_processing ? (
				<Badge variant="accent">
					<Loader2 className="size-3 animate-spin" />
					{t("server.schedules.running")}
				</Badge>
			) : null}
			{schedule.is_active ? null : (
				<Badge variant="outline">{t("server.schedules.inactive")}</Badge>
			)}
			{schedule.only_when_online ? (
				<Badge variant="neutral">{t("server.schedules.onlineOnlyBadge")}</Badge>
			) : null}
		</>
	);
}
